import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const BLOCKED_PREFIXES = ['.env', '.git'];
const BLOCKED_NAMES = new Set([
  '.DS_Store',
  'Thumbs.db',
  'node_modules',
  'api',
  'scripts',
  'package.json',
  'package-lock.json',
]);

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(abs));
    } else if (entry.isFile()) {
      out.push(abs);
    }
  }
  return out;
}

function buildReferenceCorpus() {
  const files = [
    path.join(ROOT_DIR, 'index.html'),
    path.join(ROOT_DIR, '404.html'),
    path.join(ROOT_DIR, 'vercel.json'),
    ...walkFiles(path.join(ROOT_DIR, 'src')),
  ];
  return files
    .filter((f) => fs.existsSync(f))
    .map((f) => fs.readFileSync(f, 'utf8'))
    .join('\n');
}

function isUnusedPrunableAsset(srcPath, corpus) {
  const normalized = srcPath.replace(/^\\\\\?\\/, '');
  const rel = path.relative(ROOT_DIR, normalized).split(path.sep).join('/');
  // Prune only genuinely unreferenced project banners and tech SVGs from dist/
  if (
    rel.startsWith('public/assets/projects/') ||
    rel.startsWith('public/assets/logos/tech/')
  ) {
    const base = path.basename(normalized);
    return !corpus.includes(`/${rel}`) && !corpus.includes(base);
  }
  return false;
}

function isAllowedEntry(srcPath, corpus) {
  const name = path.basename(srcPath);
  if (BLOCKED_NAMES.has(name)) return false;
  if (BLOCKED_PREFIXES.some((prefix) => name.startsWith(prefix))) return false;
  if (isUnusedPrunableAsset(srcPath, corpus)) return false;
  return true;
}

function build() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const corpus = buildReferenceCorpus();

  const staticTargets = [
    { src: 'index.html', dest: 'index.html' },
    { src: '404.html', dest: '404.html' },
    { src: 'robots.txt', dest: 'robots.txt' },
    { src: 'sitemap.xml', dest: 'sitemap.xml' },
    { src: 'src', dest: 'src' },
    { src: 'public', dest: 'public' },
  ];

  let prunedCount = 0;
  for (const { src, dest } of staticTargets) {
    const srcAbs = path.join(ROOT_DIR, src);
    const destAbs = path.join(DIST_DIR, dest);
    if (!fs.existsSync(srcAbs)) {
      throw new Error(`Missing required build input: ${src}`);
    }
    fs.cpSync(srcAbs, destAbs, {
      recursive: true,
      filter: (entryPath) => {
        const keep = isAllowedEntry(entryPath, corpus);
        if (!keep && fs.existsSync(entryPath) && fs.statSync(entryPath).isFile()) {
          prunedCount += 1;
        }
        return keep;
      },
    });
  }

  console.log(`Static build assembled in dist/ (pruned ${prunedCount} unreferenced assets)`);
}

build();
