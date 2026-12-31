import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const BLOCKED_PREFIXES = ['.env', '.git'];
const BLOCKED_NAMES = new Set(['.DS_Store', 'Thumbs.db', 'node_modules', 'api', 'scripts', 'package.json', 'package-lock.json']);

function isAllowedEntry(srcPath) {
  const name = path.basename(srcPath);
  if (BLOCKED_NAMES.has(name)) return false;
  if (BLOCKED_PREFIXES.some((prefix) => name.startsWith(prefix))) return false;
  return true;
}

function build() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  const staticTargets = [
    { src: 'index.html', dest: 'index.html' },
    { src: 'src', dest: 'src' },
    { src: 'public', dest: 'public' },
  ];

  for (const { src, dest } of staticTargets) {
    const srcAbs = path.join(ROOT_DIR, src);
    const destAbs = path.join(DIST_DIR, dest);
    if (!fs.existsSync(srcAbs)) {
      throw new Error(`Missing required build input: ${src}`);
    }
    fs.cpSync(srcAbs, destAbs, {
      recursive: true,
      filter: (entryPath) => isAllowedEntry(entryPath),
    });
  }

  console.log('Static build assembled in dist/ (index.html, src/, public/)');
}

build();
