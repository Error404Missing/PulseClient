const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const srcDir = __dirname;
const distDir = path.join(srcDir, 'dist');

if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });

const IGNORE_PATTERNS = [
  '.git',
  '.gitignore',
  '.assetsignore',
  '.freebuff',
  '.wrangler',
  '.cloud-attachments',
  '_next',
  'node_modules',
  'PulseClient',
  'design-concepts',
  'dist',
  'build.js',
  'worker.js',
  'wrangler.jsonc',
  'vercel.json',
  'radium_raw.html',
  'README.md',
  'package.json',
  'package-lock.json'
];

function shouldCopy(filename) {
  if (filename.endsWith('.jar')) return false;
  if (filename.endsWith('.cs')) return false; // cleaner sources are not public assets
  if (filename.endsWith('.bak') || filename.endsWith('.tmp')) return false;
  if (filename.endsWith('.map')) return false;
  if (filename.endsWith('.md')) return false; // internal docs, never public assets
  for (const ign of IGNORE_PATTERNS) {
    if (filename === ign || filename.startsWith(ign + '/')) return false;
  }
  return true;
}

function copyRecursive(src, dest) {
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const child of fs.readdirSync(src)) {
      if (shouldCopy(child)) {
        copyRecursive(path.join(src, child), path.join(dest, child));
      }
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

for (const item of fs.readdirSync(srcDir)) {
  if (shouldCopy(item)) {
    copyRecursive(path.join(srcDir, item), path.join(distDir, item));
  }
}

// ---------------------------------------------------------------------------
// Cache busting: rewrite every `?v=...` on a local .css/.js reference to a
// hash of that file's content, so a changed file always gets a new URL and the
// worker's 1-year immutable cache can never serve stale code.
// ---------------------------------------------------------------------------

const hashes = new Map();

function contentHash(file) {
  if (!hashes.has(file)) {
    const digest = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    hashes.set(file, digest.slice(0, 10));
  }
  return hashes.get(file);
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const REF_RE = /(["'])((?:\.\/|\/)?[A-Za-z0-9_./-]+\.(?:css|js))\?v=[^"']*\1/g;
let rewrittenRefs = 0;

for (const file of walk(distDir)) {
  if (!file.endsWith('.html')) continue;
  const html = fs.readFileSync(file, 'utf8');
  const next = html.replace(REF_RE, (match, quote, ref) => {
    const relative = ref.replace(/^\.\//, '').replace(/^\//, '');
    const target = path.join(distDir, relative);
    if (!fs.existsSync(target)) return match;
    rewrittenRefs++;
    return quote + ref + '?v=' + contentHash(target) + quote;
  });
  if (next !== html) fs.writeFileSync(file, next);
}

const files = walk(distDir);
const bytes = files.reduce((sum, file) => sum + fs.statSync(file).size, 0);

console.log(
  'Build completed! ' + files.length + ' files, ' +
  (bytes / 1024 / 1024).toFixed(2) + ' MB in dist/, ' +
  rewrittenRefs + ' asset references hashed.'
);
