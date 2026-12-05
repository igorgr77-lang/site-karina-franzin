// Gera os SVGs da marca em assets/marca/. Uso: node scripts/marca/build-logos.js
const fs = require('fs');
const path = require('path');
const { MARCA_DIR } = require('./config');
const { K_PATH, K_BOX } = require('./k');

const C = { laranja: '#ff6b35', preto: '#1a1a1a', branco: '#ffffff' };
const T = 'Karina Franzin — Assessoria de Corrida';
const f = (n) => +n.toFixed(2);
const f4 = (n) => +n.toFixed(4);

function svgDoc(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
}

// K com canto superior esquerdo em (x, y) e altura `height`.
function kAt(x, y, height, color) {
  const s = height / K_BOX.h;
  return `<path transform="translate(${f(x - K_BOX.x * s)} ${f(y - K_BOX.y * s)}) scale(${f4(s)})" d="${K_PATH}" fill="${color}"/>`;
}
const kWidth = (height) => (height * K_BOX.w) / K_BOX.h;

// Texto em arco no selo (centro 500,500), com letras da Barlow Condensed.
// run = { cap, glyphs: [{ ch, d, adv }] } (unidades da fonte). spanDeg = abertura total.
// track = espaço extra entre letras, em unidades da fonte (1000 = 1 em).
function arcText(run, { r, top, spanDeg, track, color }) {
  const gl = run.glyphs;
  const rawW = gl.reduce((a, g) => a + g.adv, 0) + track * (gl.length - 1);
  const scale = (((spanDeg * Math.PI) / 180) * r) / rawW;
  let s = (-rawW * scale) / 2;
  const out = [];
  for (const g of gl) {
    const mid = s + (g.adv * scale) / 2;
    s += (g.adv + track) * scale;
    if (!g.d) continue;
    const a = mid / r;
    const x = 500 + r * Math.sin(a);
    const y = top ? 500 - r * Math.cos(a) : 500 + r * Math.cos(a);
    const rot = ((top ? a : -a) * 180) / Math.PI;
    out.push(`<path class="glyph" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f4(scale)}) translate(${-g.adv / 2} ${run.cap / 2})" d="${g.d}" fill="${color}"/>`);
  }
  return out.join('');
}

const SELOS = {
  'kf-selo-colorido': { borda: C.branco, cima: C.laranja, baixo: C.preto, centro: C.preto, anel: C.laranja, k: C.branco, textoCima: C.preto, textoBaixo: C.laranja },
  'kf-selo-preto': { borda: C.branco, cima: C.preto, baixo: C.preto, centro: C.preto, anel: C.branco, k: C.branco, textoCima: C.branco, textoBaixo: C.branco },
  'kf-selo-branco': { borda: C.preto, cima: C.branco, baixo: C.branco, centro: C.branco, anel: C.preto, k: C.preto, textoCima: C.preto, textoBaixo: C.preto },
};

function selo(p, wp) {
  const kh = 500;
  return [
    `<circle cx="500" cy="500" r="498" fill="${p.borda}"/>`,
    `<path d="M14 500A486 486 0 0 1 986 500Z" fill="${p.cima}"/>`,
    `<path d="M14 500A486 486 0 0 0 986 500Z" fill="${p.baixo}"/>`,
    `<rect x="14" y="496" width="972" height="8" fill="${p.borda}"/>`,
    `<circle cx="500" cy="500" r="320" fill="${p.centro}" stroke="${p.borda}" stroke-width="8"/>`,
    `<circle cx="500" cy="500" r="290" fill="none" stroke="${p.anel}" stroke-width="16"/>`,
    kAt(500 - kWidth(kh) / 2, 500 - kh / 2, kh, p.k),
    arcText(wp.seloNome, { r: 403, top: true, spanDeg: 144, track: 230, color: p.textoCima }),
    arcText(wp.descritor, { r: 403, top: false, spanDeg: 148, track: 200, color: p.textoBaixo }),
  ].join('');
}

// ---- Versões com o nome (dependem de wordmark-paths.json, Task 3) ----
function run(glyphs, scale, track = 0) {
  let x = 0;
  const parts = [];
  glyphs.forEach((g, i) => {
    if (g.d) parts.push(`<path transform="translate(${f(x)} 0) scale(${f4(scale)})" d="${g.d}"/>`);
    x += g.adv * scale + (i < glyphs.length - 1 ? track : 0);
  });
  return { body: parts.join(''), width: x };
}
function justify(glyphs, scale, width) {
  const raw = run(glyphs, scale).width;
  return run(glyphs, scale, Math.max(0, (width - raw) / (glyphs.length - 1)));
}

const WM = {
  claro: { k: C.laranja, nome: C.preto, desc: C.laranja, fio: C.laranja },
  escuro: { k: C.branco, nome: C.branco, desc: C.laranja, fio: C.laranja },
  laranja: { k: C.branco, nome: C.preto, desc: C.branco, fio: C.branco },
};

function horizontal(wp, p) {
  const nome = run(wp.nome.glyphs, 92 / wp.nome.cap);
  const desc = justify(wp.descritor.glyphs, 30 / wp.descritor.cap, nome.width);
  const kH = 200;
  const fioX = kWidth(kH) + 36;
  const tx = fioX + 6 + 36;
  const w = tx + Math.max(nome.width, desc.width) + 6;
  const body = kAt(0, 0, kH, p.k)
    + `<rect x="${f(fioX)}" y="20" width="6" height="160" fill="${p.fio}"/>`
    + `<g transform="translate(${f(tx)} 120)" fill="${p.nome}">${nome.body}</g>`
    + `<g transform="translate(${f(tx)} 172)" fill="${p.desc}">${desc.body}</g>`;
  return { w, h: 200, body };
}

function vertical(wp, p) {
  const sN = 120 / wp.nome.cap;
  const sp = wp.nome.glyphs.findIndex((g) => g.ch === ' ');
  const l1 = run(wp.nome.glyphs.slice(0, sp), sN);
  const l2 = run(wp.nome.glyphs.slice(sp + 1), sN);
  const W = Math.max(l1.width, l2.width);
  const desc = justify(wp.descritor.glyphs, 34 / wp.descritor.cap, W);
  const w = Math.max(W, desc.width) + 20;
  const kH = 260;
  const body = kAt((w - kWidth(kH)) / 2, 0, kH, p.k)
    + `<g transform="translate(${f((w - l1.width) / 2)} 430)" fill="${p.nome}">${l1.body}</g>`
    + `<g transform="translate(${f((w - l2.width) / 2)} 574)" fill="${p.nome}">${l2.body}</g>`
    + `<rect x="${f((w - W) / 2)}" y="604" width="${f(W)}" height="8" fill="${p.fio}"/>`
    + `<g transform="translate(${f((w - desc.width) / 2)} 670)" fill="${p.desc}">${desc.body}</g>`;
  return { w, h: 680, body };
}

function write(name, w, h, body, title) {
  fs.writeFileSync(path.join(MARCA_DIR, `${name}.svg`), svgDoc(w, h, body, title));
  console.log('✓', `${name}.svg`);
}

const WP = path.join(__dirname, 'wordmark-paths.json');
if (!fs.existsSync(WP)) {
  console.error('Falta scripts/marca/wordmark-paths.json. Rode: python -I scripts/marca/text-to-path.py scripts/marca/fonts scripts/marca/wordmark-paths.json');
  process.exit(1);
}
const WP_DATA = JSON.parse(fs.readFileSync(WP, 'utf8'));

fs.mkdirSync(MARCA_DIR, { recursive: true });

for (const [n, c] of [['kf-k-laranja', C.laranja], ['kf-k-preto', C.preto], ['kf-k-branco', C.branco]]) {
  write(n, K_BOX.w, K_BOX.h, kAt(0, 0, K_BOX.h, c), 'Karina Franzin');
}
for (const [n, bg] of [['kf-k-branco-sobre-laranja', C.laranja], ['kf-k-branco-sobre-preto', C.preto]]) {
  const h = 560;
  write(n, 1000, 1000, `<rect width="1000" height="1000" fill="${bg}"/>${kAt(500 - kWidth(h) / 2, 500 - h / 2, h, C.branco)}`, 'Karina Franzin');
}
for (const [n, p] of Object.entries(SELOS)) write(n, 1000, 1000, selo(p, WP_DATA), T);

for (const [v, p] of Object.entries(WM)) {
  const hz = horizontal(WP_DATA, p);
  write(`kf-horizontal-${v}`, hz.w, hz.h, hz.body, T);
  const vt = vertical(WP_DATA, p);
  write(`kf-vertical-${v}`, vt.w, vt.h, vt.body, T);
}
