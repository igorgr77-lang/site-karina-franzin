#!/usr/bin/env node
// Verificações da identidade visual. Uso: node scripts/marca/test-marca.js [grupo...]
const fs = require('fs');
const path = require('path');
const { ROOT, MARCA_DIR, LOGOS, WORDMARKS, ALL_SVGS, PNG_SIZES, SKIP_HTML, listHtml } = require('./config');

const abs = (p) => path.join(ROOT, p);
const exists = (p) => fs.existsSync(abs(p));
const read = (p) => fs.readFileSync(abs(p), 'utf8');

function checkSvgs(names) {
  const errs = [];
  for (const n of names) {
    const p = path.join(MARCA_DIR, `${n}.svg`);
    if (!fs.existsSync(p)) { errs.push(`falta assets/marca/${n}.svg`); continue; }
    const s = fs.readFileSync(p, 'utf8');
    if (!/<svg[^>]+viewBox="0 0 [\d.]+ [\d.]+"/.test(s)) errs.push(`${n}.svg sem viewBox`);
    if (/<text|font-family/.test(s)) errs.push(`${n}.svg depende de fonte`);
    if (/f7931e/i.test(s)) errs.push(`${n}.svg usa #f7931e`);
  }
  return errs;
}

async function dims(p) {
  const sharp = require('sharp');
  const m = await sharp(abs(p)).metadata();
  return `${m.width}x${m.height}`;
}

const checks = {
  logos() {
    const errs = checkSvgs(LOGOS);
    if (exists('assets/marca/kf-selo-colorido.svg')) {
      const selo = read('assets/marca/kf-selo-colorido.svg');
      const n = (selo.match(/class="glyph"/g) || []).length;
      if (n !== 32) errs.push(`selo com ${n} letras, esperado 32`);
      if (!selo.includes('#ff6b35')) errs.push('selo sem #ff6b35');
    }
    return errs;
  },
  wordmarks() {
    const errs = checkSvgs(WORDMARKS);
    if (!exists('scripts/marca/wordmark-paths.json')) errs.push('falta scripts/marca/wordmark-paths.json');
    return errs;
  },
  async png() {
    const errs = [];
    const want = {
      'favicon.png': '512x512',
      'apple-touch-icon.png': '180x180',
      'assets/img/KarinaFranzin80.webp': '80x84',
      'assets/img/logoKarinaFranzin.png': '350x368',
      'assets/img/logo.jpg': '1080x1136',
      'assets/marca/png/kf-selo-colorido-perfil-1080.png': '1080x1080',
    };
    for (const n of ALL_SVGS) for (const s of PNG_SIZES) want[`assets/marca/png/${n}-${s}.png`] = String(s);
    for (const [p, d] of Object.entries(want)) {
      if (!exists(p)) { errs.push(`falta ${p}`); continue; }
      const got = await dims(p);
      if (d.includes('x') ? got !== d : !got.startsWith(`${d}x`)) errs.push(`${p} é ${got}, esperado ${d}`);
    }
    if (!exists('favicon.svg')) errs.push('falta favicon.svg');
    if (!read('site.webmanifest').includes('Assessoria de Corrida')) errs.push('manifest sem "Assessoria de Corrida"');
    return errs;
  },
  site() {
    const errs = [];
    for (const rel of listHtml()) {
      if (SKIP_HTML.has(rel)) continue;
      const h = read(rel);
      // O schema (publisher.logo) pode continuar usando o arquivo, que foi regerado com o selo novo.
      if (/<img[^>]+KarinaFranzin80\.webp[^>]*class="navbar-logo"/.test(h)) errs.push(`${rel}: menu ainda usa o selo de 80px`);
      for (const u of h.match(/https:\/\/fonts\.googleapis\.com\/css2\?family=Inter[^"']*/g) || []) {
        if (!u.includes('Barlow+Condensed')) { errs.push(`${rel}: fonte sem Barlow Condensed`); break; }
      }
      if (/rel="icon"/.test(h) && !h.includes('favicon.svg')) errs.push(`${rel}: sem favicon.svg`);
    }
    if (!read('components/navbar.html').includes('kf-horizontal-escuro.svg')) errs.push('navbar.html sem logo novo');
    const css = read('css/styles.css');
    for (const t of ['--font-display', '--kf-laranja', '.navbar-wordmark']) if (!css.includes(t)) errs.push(`styles.css sem ${t}`);
    return errs;
  },
  pagina() {
    const errs = [];
    if (!exists('marca/index.html')) return ['falta marca/index.html'];
    const h = read('marca/index.html');
    if (!/<meta name="robots" content="noindex, nofollow">/.test(h)) errs.push('marca sem noindex');
    for (const t of ['/marca/assets/marca.css', '/marca/assets/marca.js']) if (!h.includes(t)) errs.push(`marca sem ${t}`);
    if (!exists('marca/assets/marca.js')) errs.push('falta marca.js');
    else {
      const js = read('marca/assets/marca.js');
      for (const n of ALL_SVGS) if (!js.includes(`'${n}'`)) errs.push(`marca.js sem ${n}`);
    }
    if (read('sitemap.xml').includes('/marca')) errs.push('sitemap inclui /marca');
    if (!read('admin/index.html').includes('href="/marca/"')) errs.push('admin sem link para /marca/');
    return errs;
  },
  manual() {
    const errs = [];
    const m = read('MANUAL_DE_MARCA.md');
    for (const t of ['Assessoria de Corrida', '/marca/', 'Barlow Condensed', 'kf-horizontal-escuro.svg']) {
      if (!m.includes(t)) errs.push(`manual sem "${t}"`);
    }
    if (/f7931e/i.test(m)) errs.push('manual ainda cita #f7931e');
    if (/Montserrat|Bebas/.test(m)) errs.push('manual ainda cita Montserrat/Bebas');
    return errs;
  },
};

(async () => {
  const groups = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(checks);
  let fail = 0;
  for (const g of groups) {
    if (!checks[g]) { console.error(`grupo desconhecido: ${g}`); process.exit(2); }
    const errs = await checks[g]();
    if (errs.length) {
      fail++;
      console.log(`✗ ${g}`);
      errs.slice(0, 15).forEach((e) => console.log(`   - ${e}`));
      if (errs.length > 15) console.log(`   … e mais ${errs.length - 15}`);
    } else {
      console.log(`✓ ${g}`);
    }
  }
  process.exit(fail ? 1 : 0);
})();
