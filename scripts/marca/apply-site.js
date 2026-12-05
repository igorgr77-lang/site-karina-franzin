// Aplica a marca nos HTMLs. Pode rodar de novo sem duplicar nada.
// Uso: node scripts/marca/apply-site.js [--dry]
const fs = require('fs');
const path = require('path');
const { ROOT, MARCA_DIR, SKIP_HTML, listHtml } = require('./config');

const DRY = process.argv.includes('--dry');
const svg = fs.readFileSync(path.join(MARCA_DIR, 'kf-horizontal-escuro.svg'), 'utf8');
const [, vw, vh] = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
const H = 40;
const W = Math.round((H * vw) / vh);

const NAV_OLD = /<img src="\/assets\/img\/KarinaFranzin80\.webp" alt="Karina Franzin" class="navbar-logo">\s*<span class="navbar-name">Karina Franzin<\/span>/g;
const NAV_NEW = `<img src="/assets/marca/kf-horizontal-escuro.svg" alt="Karina Franzin — Assessoria de Corrida" class="navbar-wordmark" width="${W}" height="${H}">`;
const BARLOW = '&family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;0,800;1,800';

function aplicar(html) {
  let out = html.replace(NAV_OLD, NAV_NEW);
  out = out.replace(/https:\/\/fonts\.googleapis\.com\/css2\?family=Inter[^"']*/g, (u) => (
    u.includes('Barlow+Condensed') ? u : u.replace('&display=swap', `${BARLOW}&display=swap`)
  ));
  if (/rel="icon"/.test(out) && !out.includes('favicon.svg')) {
    out = out.replace(/(\s*)(<link rel="icon")/, '$1<link rel="icon" type="image/svg+xml" href="/favicon.svg">$1$2');
  }
  return out;
}

const alterados = [];
for (const rel of listHtml()) {
  if (SKIP_HTML.has(rel)) continue;
  const p = path.join(ROOT, rel);
  const antes = fs.readFileSync(p, 'utf8');
  const depois = aplicar(antes);
  if (depois !== antes) {
    alterados.push(rel);
    if (!DRY) fs.writeFileSync(p, depois);
  }
}
console.log(`${DRY ? '[simulação] ' : ''}${alterados.length} arquivos alterados (logo ${W}x${H}):`);
alterados.forEach((a) => console.log(` - ${a}`));
console.log(`Ignorados (alterações do usuário): ${[...SKIP_HTML].join(', ')}`);
