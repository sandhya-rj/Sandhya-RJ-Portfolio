import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Load .env.local if present (without overriding existing process.env)
const envLocalPath = path.join(ROOT_DIR, '.env.local');
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const require = createRequire(import.meta.url);
const contactHandler = require('../api/contact.js');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const CLEAN_ROUTES = {
  '/': '/index.html',
  '/resume': '/public/assets/resume/Sandhya-RJ-CV.pdf',
  '/resume/': '/public/assets/resume/Sandhya-RJ-CV.pdf',
  '/favicon.ico': '/public/assets/meta/favicon.ico',
  '/favicon.png': '/public/assets/head/contact-avatar-256.png',
  '/og.png': '/public/assets/meta/og-card.png',
};

const IMAGE_ASSET_REGEX = /^\/public\/assets\/.+\.(?:jpeg|jpg|png|webp|svg|gif|avif)$/i;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const PORT = Number(process.env.PORT || 8000);

function send404(req, res) {
  const notFoundPath = path.join(ROOT_DIR, '404.html');
  fs.readFile(notFoundPath, (err, html) => {
    if (err) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    res.end(html);
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/api/contact' || reqUrl.pathname === '/api/contact/') {
    Object.entries(SECURITY_HEADERS).forEach(([k, v]) => res.setHeader(k, v));
    if (req.method === 'POST') {
      try {
        const chunks = [];
        let totalBytes = 0;
        for await (const chunk of req) {
          totalBytes += chunk.length;
          if (totalBytes > 64 * 1024) {
            res.statusCode = 413;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, code: 'BODY_TOO_LARGE', error: 'Payload too large.' }));
            return;
          }
          chunks.push(chunk);
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        req.body = raw ? JSON.parse(raw) : {};
      } catch {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, code: 'INVALID_JSON', error: 'Invalid JSON payload.' }));
        return;
      }
    }
    return contactHandler(req, res);
  }

  let pathname;
  try {
    pathname = decodeURIComponent(reqUrl.pathname);
  } catch {
    send404(req, res);
    return;
  }

  // Block direct top-level browser-tab navigation to image assets under /public/assets/
  if (
    IMAGE_ASSET_REGEX.test(pathname) &&
    String(req.headers['sec-fetch-dest'] || '').toLowerCase() === 'document'
  ) {
    res.writeHead(307, {
      ...SECURITY_HEADERS,
      Location: '/',
      Vary: 'Sec-Fetch-Dest',
      'Cache-Control': 'no-store',
    });
    res.end();
    return;
  }

  const isResumeRoute = pathname === '/resume' || pathname === '/resume/';
  if (Object.prototype.hasOwnProperty.call(CLEAN_ROUTES, pathname)) {
    pathname = CLEAN_ROUTES[pathname];
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT_DIR, safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403, SECURITY_HEADERS);
    res.end('Forbidden');
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      send404(req, res);
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const isResumePdf = isResumeRoute || pathname === '/public/assets/resume/Sandhya-RJ-CV.pdf';
    const isImageAsset = IMAGE_ASSET_REGEX.test(pathname);
    const headers = isResumePdf
      ? {
          ...SECURITY_HEADERS,
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'inline; filename="Sandhya-RJ-CV.pdf"',
          'Cache-Control': 'public, max-age=3600, must-revalidate',
        }
      : {
          ...SECURITY_HEADERS,
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          ...(isImageAsset ? { Vary: 'Sec-Fetch-Dest' } : {}),
        };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Portfolio dev server running at http://localhost:${PORT}`);
});
