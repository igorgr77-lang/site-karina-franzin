// Configuração compartilhada dos scripts da marca.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const MARCA_DIR = path.join(ROOT, 'assets', 'marca');

const LOGOS = [
  'kf-k-laranja', 'kf-k-preto', 'kf-k-branco',
  'kf-k-branco-sobre-laranja', 'kf-k-branco-sobre-preto',
  'kf-selo-colorido', 'kf-selo-preto', 'kf-selo-branco',
];
const WORDMARKS = [
  'kf-horizontal-claro', 'kf-horizontal-escuro', 'kf-horizontal-laranja',
  'kf-vertical-claro', 'kf-vertical-escuro', 'kf-vertical-laranja',
];
const ALL_SVGS = [...LOGOS, ...WORDMARKS];
const PNG_SIZES = [512, 1024];

// Páginas que o apply-site.js não deve tocar (ex.: com alterações não commitadas). Vazio = todas.
const SKIP_HTML = new Set([]);

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'scratch', 'modelofrontend', 'portifolio', 'admin',
  'artigos-rascunhos', 'skills', 'agent', 'docs', 'cloudflare-worker', 'marca', 'scripts',
]);

function listHtml(dir = ROOT, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!IGNORE_DIRS.has(e.name)) listHtml(full, out);
    } else if (e.name.endsWith('.html')) {
      out.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
  }
  return out;
}

module.exports = { ROOT, MARCA_DIR, LOGOS, WORDMARKS, ALL_SVGS, PNG_SIZES, SKIP_HTML, listHtml };
