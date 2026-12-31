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

function recordSend(ip, now = Date.now()) {
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipSendLog.get(ip) || []).filter((ts) => ts > cutoff);
  timestamps.push(now);
  ipSendLog.set(ip, timestamps);
}

function isValidEmailSyntax(email) {
  if (typeof email !== 'string') return false;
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
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('BODY_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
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
  res.end(JSON.stringify(payload));
}

async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { ok: false, code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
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

    const fromAddress = (process.env.RESEND_FROM_EMAIL && process.env.RESEND_FROM_EMAIL.trim()) || DEFAULT_FROM_EMAIL;
    const sentAt = new Date().toISOString();
    const safeEmail = escapeHtml(emailCheck.email);
    const safeMessageHtml = escapeHtml(trimmedMessage).replace(/\r?\n/g, '<br />');
    const safeTimestamp = escapeHtml(sentAt);

    const resend = new Resend(apiKey.trim());
    try {
      const { data, error } = await resend.emails.send({
        from: fromAddress,
        to: [RECIPIENT_EMAIL],
        replyTo: emailCheck.email,
        subject: `Portfolio Message from ${emailCheck.email}`,
        text: `From: ${emailCheck.email}\nSent at: ${sentAt}\n\n${trimmedMessage}`,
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
  resolveMxWithTimeout,
  validateEmailFull,
  pruneAndCountRateLimit,
  recordSend,
  ipSendLog,
};
