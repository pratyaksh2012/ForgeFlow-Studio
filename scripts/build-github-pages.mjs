import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const docsDir = path.join(root, 'docs');
const publicDir = path.join(root, 'public');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ not found. Run "vite build" first.');
}

// 1. Create clean pre-built /docs folder for GitHub Pages (zero Actions needed)
fs.rmSync(docsDir, { recursive: true, force: true });
fs.mkdirSync(docsDir, { recursive: true });

function copyStaticDist(src, dest) {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    // Skip generated zips so static output stays lean and never nests recursively
    if (entry.name.endsWith('.zip')) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      copyStaticDist(from, to);
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

copyStaticDist(distDir, docsDir);
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '');
fs.writeFileSync(path.join(root, '.nojekyll'), '');

// Also create a clean 404.html fallback matching index.html for static hosts
fs.copyFileSync(path.join(docsDir, 'index.html'), path.join(docsDir, '404.html'));

fs.mkdirSync(publicDir, { recursive: true });

// 2. Build zero-config GitHub-ready static site ZIP (drop straight into repo root, zero build step)
async function createStaticSiteZip() {
  const zip = new JSZip();
  function walk(dir, rel) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const r = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, r);
      else zip.file(r, fs.readFileSync(full));
    }
  }
  walk(docsDir, '');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const outPath = path.join(publicDir, 'forgeflow-github-pages.zip');
  fs.writeFileSync(outPath, buf);
  console.log(`Created public/forgeflow-github-pages.zip (${buf.length} bytes)`);
}

// 3. Build full editable source ZIP (includes src/, docs/, .nojekyll, and GitHub workflow)
async function createSourceZip() {
  const zip = new JSZip();
  const skip = new Set(['node_modules', 'dist', '.git', 'public']);
  function walk(dir, rel) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      const r = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(full, r);
      else zip.file(r, fs.readFileSync(full));
    }
  }
  walk(root, '');
  const buf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const outPath = path.join(publicDir, 'forgeflow-studio.zip');
  fs.writeFileSync(outPath, buf);
  console.log(`Created public/forgeflow-studio.zip (${buf.length} bytes)`);
}

await createStaticSiteZip();
await createSourceZip();
console.log('Updated docs/ pre-built GitHub Pages folder with .nojekyll');
