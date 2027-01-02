const dns = require('node:dns');
const { Resend } = require('resend');
const disposableDomainsList = require('disposable-email-domains');

const RECIPIENT_EMAIL = 'sandhyarj777@gmail.com';
const DEFAULT_FROM_EMAIL = 'onboarding@resend.dev';
const MX_TIMEOUT_MS = 3000;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_SENDS = 2;
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_RATE_LOG_ENTRIES = 1000;

const ALLOWED_EXACT_ORIGINS = new Set([
  'https://sandhyarj.cv',
  'https://www.sandhyarj.cv',
  'http://localhost:8000',
  'http://127.0.0.1:8000',
]);

const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const DISPOSABLE_DOMAINS = new Set(
  Array.isArray(disposableDomainsList)
    ? disposableDomainsList.map((d) => String(d).toLowerCase())
    : []
);

// In-memory per-IP sliding window store (resets on cold start in serverless)
const ipSendLog = new Map();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers && req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function pruneAndCountRateLimit(ip, now = Date.now()) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipSendLog.get(ip) || []).filter((ts) => ts > cutoff);
  if (timestamps.length === 0) {
    ipSendLog.delete(ip);
  } else {
    ipSendLog.set(ip, timestamps);
  }
  return timestamps.length;
}

function isAllowedOriginHeader(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    const origin = `${parsed.protocol}//${parsed.host}`.toLowerCase();
    if (ALLOWED_EXACT_ORIGINS.has(origin)) return true;
    if (
      parsed.protocol === 'https:' &&
      /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(parsed.hostname)
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isRequestOriginAllowed(req) {
  const origin = req.headers && req.headers.origin;
  if (typeof origin === 'string' && origin.trim().length > 0) {
    return isAllowedOriginHeader(origin.trim());
  }
  const referer = req.headers && req.headers.referer;
  if (typeof referer === 'string' && referer.trim().length > 0) {
    return isAllowedOriginHeader(referer.trim());
  }
  return true;
}

function sanitizeHeaderValue(str) {
  return String(str || '').replace(/[\r\n\0-\x1f\x7f]+/g, '').trim();
}

function recordSend(ip, now = Date.now()) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  if (ipSendLog.size >= MAX_RATE_LOG_ENTRIES) {
    for (const [k, list] of ipSendLog) {
      const kept = list.filter((ts) => ts > cutoff);
      if (kept.length === 0) ipSendLog.delete(k);
      else ipSendLog.set(k, kept);
    }
  }
  const timestamps = (ipSendLog.get(ip) || []).filter((ts) => ts > cutoff);
  timestamps.push(now);
  ipSendLog.set(ip, timestamps);
}

function isValidEmailSyntax(email) {
  if (typeof email !== 'string') return false;
  if (/[\r\n\0-\x1f\x7f]/.test(email)) return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return EMAIL_REGEX.test(trimmed);
}

function isDisposableDomain(domain) {
  const parts = domain.toLowerCase().split('.');
  for (let i = 0; i < parts.length - 1; i++) {
    const candidate = parts.slice(i).join('.');
    if (DISPOSABLE_DOMAINS.has(candidate)) return true;
  }
  return false;
}

async function resolveMxWithTimeout(domain, timeoutMs = MX_TIMEOUT_MS) {
  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('MX_TIMEOUT')), timeoutMs);
  });

  try {
    const records = await Promise.race([dns.promises.resolveMx(domain), timeoutPromise]);
    return Array.isArray(records) && records.some((r) => r && r.exchange && r.exchange.trim().length > 0);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function validateEmailFull(rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';
  if (!isValidEmailSyntax(email)) {
    return { ok: false, status: 400, code: 'INVALID_EMAIL', error: 'Invalid email address.' };
  }

  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  if (isDisposableDomain(domain)) {
    return { ok: false, status: 400, code: 'DISPOSABLE_EMAIL', error: 'Disposable email domains are not allowed.' };
  }

  const hasMx = await resolveMxWithTimeout(domain);
  if (!hasMx) {
    return { ok: false, status: 400, code: 'INVALID_MX', error: 'Domain does not appear to accept email.' };
  }

  return { ok: true, email };
}

async function verifyTurnstileToken(token, remoteIp) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !secret.trim()) {
    return true; // Optional: inactive unless TURNSTILE_SECRET_KEY is configured
  }
  if (typeof token !== 'string' || !token.trim()) {
    return false;
  }

  try {
    const body = new URLSearchParams();
    body.set('secret', secret.trim());
    body.set('response', token.trim());
    if (remoteIp && remoteIp !== 'unknown') {
      body.set('remoteip', remoteIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
    if (!response.ok) return false;
    const data = await response.json();
    return Boolean(data && data.success);
  } catch {
    return false;
  }
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object') {
      if (Array.isArray(req.body)) throw new Error('INVALID_JSON');
      return req.body;
    }
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        throw new Error('BODY_TOO_LARGE');
      }
      const parsed = req.body ? JSON.parse(req.body) : {};
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('INVALID_JSON');
      }
      return parsed;
    }
    throw new Error('INVALID_JSON');
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (tooLarge) return reject(new Error('BODY_TOO_LARGE'));
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(new Error('INVALID_JSON'));
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
  }

  if (!isRequestOriginAllowed(req)) {
    return sendJson(res, 403, { ok: false, code: 'ORIGIN_NOT_ALLOWED', error: 'Origin not allowed.' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    if (err && err.message === 'BODY_TOO_LARGE') {
      return sendJson(res, 413, { ok: false, code: 'BODY_TOO_LARGE', error: 'Payload too large.' });
    }
    return sendJson(res, 400, { ok: false, code: 'INVALID_JSON', error: 'Invalid JSON payload.' });
  }

  const { action, email, message, company_website, turnstileToken } = body || {};

  // Silent honeypot trap: pretend everything succeeded without sending email
  if (typeof company_website === 'string' && company_website.trim().length > 0) {
    return sendJson(res, 200, { ok: true });
  }

  if (action === 'verify_email') {
    const check = await validateEmailFull(email);
    if (!check.ok) {
      return sendJson(res, check.status, { ok: false, code: check.code, error: check.error });
    }
    return sendJson(res, 200, { ok: true, valid: true });
  }

  if (action === 'send') {
    const clientIp = getClientIp(req);
    const recentCount = pruneAndCountRateLimit(clientIp);
    if (recentCount >= RATE_LIMIT_MAX_SENDS) {
      return sendJson(res, 429, {
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Rate limit exceeded. Maximum 2 messages per hour.',
      });
    }

    const turnstileOk = await verifyTurnstileToken(turnstileToken, clientIp);
    if (!turnstileOk) {
      return sendJson(res, 403, {
        ok: false,
        code: 'TURNSTILE_FAILED',
        error: 'Verification check failed.',
      });
    }

    const emailCheck = await validateEmailFull(email);
    if (!emailCheck.ok) {
      return sendJson(res, emailCheck.status, { ok: false, code: emailCheck.code, error: emailCheck.error });
    }

    const trimmedMessage = typeof message === 'string' ? message.trim() : '';
    if (trimmedMessage.length < MIN_MESSAGE_LENGTH || trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      return sendJson(res, 400, {
        ok: false,
        code: 'INVALID_MESSAGE',
        error: `Message must be between ${MIN_MESSAGE_LENGTH} and ${MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      return sendJson(res, 500, {
        ok: false,
        code: 'CONFIG_ERROR',
        error: 'Email service is not configured.',
      });
    }

    const fromAddress = sanitizeHeaderValue(
      (process.env.RESEND_FROM_EMAIL && process.env.RESEND_FROM_EMAIL.trim()) || DEFAULT_FROM_EMAIL
    );
    const cleanReplyEmail = sanitizeHeaderValue(emailCheck.email);
    const sentAt = new Date().toISOString();
    const safeEmail = escapeHtml(cleanReplyEmail);
    const safeMessageHtml = escapeHtml(trimmedMessage).replace(/\r?\n/g, '<br />');
    const safeTimestamp = escapeHtml(sentAt);

    const resend = new Resend(apiKey.trim());
    try {
      const { data, error } = await resend.emails.send({
        from: fromAddress,
        to: [RECIPIENT_EMAIL],
        replyTo: cleanReplyEmail,
        subject: `Portfolio Message from ${cleanReplyEmail}`,
        text: `From: ${cleanReplyEmail}\nSent at: ${sentAt}\n\n${trimmedMessage}`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; line-height: 1.55; max-width: 600px;">
            <h2 style="margin: 0 0 12px; font-size: 18px; color: #0b2447;">New Portfolio Message</h2>
            <p style="margin: 0 0 6px; font-size: 14px;"><strong>From:</strong> <a href="mailto:${safeEmail}">${safeEmail}</a></p>
            <p style="margin: 0 0 16px; font-size: 13px; color: #64748b;"><strong>Sent at:</strong> ${safeTimestamp}</p>
            <div style="padding: 14px 16px; border-radius: 12px; background: #f4f7fb; border: 1px solid #e2e8f0; font-size: 14px; color: #0f172a;">
              ${safeMessageHtml}
            </div>
          </div>
        `,
      });

      if (error) {
        return sendJson(res, 502, {
          ok: false,
          code: 'DELIVERY_FAILED',
          error: 'Failed to deliver email.',
        });
      }

      recordSend(clientIp);
      return sendJson(res, 200, { ok: true, id: (data && data.id) || null });
    } catch {
      return sendJson(res, 502, {
        ok: false,
        code: 'DELIVERY_FAILED',
        error: 'Failed to deliver email.',
      });
    }
  }

  return sendJson(res, 400, { ok: false, code: 'INVALID_ACTION', error: 'Unsupported action.' });
}

module.exports = handler;
module.exports._internal = {
  isValidEmailSyntax,
  isDisposableDomain,
  isAllowedOriginHeader,
  sanitizeHeaderValue,
  resolveMxWithTimeout,
  validateEmailFull,
  pruneAndCountRateLimit,
  recordSend,
  ipSendLog,
};
