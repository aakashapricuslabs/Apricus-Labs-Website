// Static build: copies the public site into dist/ for Vercel.
// Every .html file in the root and in the listed page folders is published
// automatically, so new pages never need to be registered here.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const dist = path.join(root, 'dist');

// Pages and folders that exist in the repo but must NOT be published.
const EXCLUDE_HTML = new Set([
  'ai-services.html',
  'government-ai.html',
  'public-ai.html',
]);

// Folders copied as-is (assets, styles, scripts, documents, nested pages).
const DIRS = ['css', 'js', 'assets', 'certificates', 'downloads', 'industries', 'resources', 'use-cases', 'case-studies', '.well-known'];

// Root-level non-HTML files to publish.
const FILES = ['robots.txt', 'llms.txt', 'favicon.ico'];

if (fs.existsSync(dist)) fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

let count = 0;
for (const name of fs.readdirSync(root)) {
  if (name.endsWith('.html') && !EXCLUDE_HTML.has(name)) {
    fs.copyFileSync(path.join(root, name), path.join(dist, name));
    count++;
  }
}

for (const item of [...DIRS, ...FILES]) {
  const src = path.join(root, item);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(dist, item), {
      recursive: true,
      filter: (p) => !/README\.txt$/i.test(p),
    });
  }
}

// ---- sitemap.xml (generated from the published pages) ----
const SITE = 'https://apricuslabs.io';
const NO_INDEX = new Set(['404.html', 'thank-you.html']);
const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!['css', 'js', 'assets', 'certificates', 'downloads', '.well-known'].includes(entry.name)) walk(full); continue; }
    if (!entry.name.endsWith('.html') || NO_INDEX.has(entry.name)) continue;
    const html = fs.readFileSync(full, 'utf8');
    if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) continue;
    let rel = path.relative(dist, full).split(path.sep).join('/').replace(/\.html$/, '');
    if (rel === 'index') rel = '';
    pages.push(rel);
  }
})(dist);
const priority = (p) => (p === '' ? '1.0' : ['ems', 'ndr', 'sd-wan'].includes(p) ? '0.9' : p.startsWith('resources/') || p.startsWith('industries/') || p.startsWith('use-cases/') || p.startsWith('case-studies/') ? '0.7' : ['privacy', 'terms'].includes(p) ? '0.3' : '0.8');
const today = new Date().toISOString().slice(0, 10);
pages.sort((a, b) => (a === '' ? -1 : b === '' ? 1 : a.localeCompare(b)));
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.map((p) => `  <url><loc>${SITE}/${p}</loc><lastmod>${today}</lastmod><priority>${priority(p)}</priority></url>`).join('\n') +
  '\n</urlset>\n';
fs.writeFileSync(path.join(dist, 'sitemap.xml'), xml);

console.log(`Static dist built successfully: ${count} root pages, ${pages.length} URLs in sitemap.xml.`);
