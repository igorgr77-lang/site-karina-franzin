// Testes do kit digital. Uso: node scripts/kit/test-kit.js [modelo|arte|arquivos]
const fs = require('fs');
const path = require('path');
const { ROOT, OUT_DIR, BUILD_DIR, PALETTE, FORMATS, ROLES, KIT_FORMAT } = require('./config');
const designs = require('./pages');
const campanhas = require('./campanhas');

const fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const grupo = process.argv[2];
const roda = (g) => !grupo || grupo === g;

// Quebra de linha gulosa por palavra, com largura média de caractere.
function estimateLines(text, w, px) {
  let lines = 0;
  for (const par of text.split('\n')) {
    let line = 0;
    lines += 1;
    for (const word of par.split(' ')) {
      const ww = word.length * px;
      if (ww > w) return Infinity; // palavra não cabe na caixa
      const need = line === 0 ? ww : line + px + ww;
      if (need > w) { lines += 1; line = ww; } else line = need;
    }
  }
  return lines;
}

// Faixa x da faixa diagonal na altura y (ou null se y fora dela).
function faixaX(fx, y) {
  if (y < fx.y0 || y > fx.y1) return null;
  const d = 0.9 * (y - fx.y0);
  return [fx.x - d, fx.x + fx.w - d];
}
function boxTouchesFaixa(b, fx) {
  const y0 = Math.max(b.y, fx.y0);
  const y1 = Math.min(b.y + b.h, fx.y1);
  if (y0 > y1) return false;
  return [y0, y1].some((y) => {
    const [a, z] = faixaX(fx, y);
    return a < b.x + b.w && z > b.x;
  });
}

const all = [];
if (roda('modelo') || roda('arte') || roda('arquivos')) {
  const { layoutPage } = require('./layouts');
  for (const d of [...designs, ...campanhas]) for (const p of d.pages) all.push({ d, p, L: layoutPage(p, d.format) });
}

if (roda('modelo')) {
  const total = designs.reduce((a, d) => a + d.pages.length, 0);
  check(designs.length === 5, `5 designs (há ${designs.length})`);
  check(total === 22, `22 páginas (há ${total})`);
  for (const { d, p, L } of all) {
    const id = `${d.id}:${p.id}`;
    const F = FORMATS[d.format];
    check(L.w === F.w && L.h === F.h, `${id}: medida ${L.w}x${L.h}`);
    const temK = !!L.art.kGigante;
    check(temK === (L.art.assinatura.tipo === 'nome'), `${id}: K uma vez por peça (kGigante=${temK}, assinatura=${L.art.assinatura.tipo})`);
    const cores = [L.art.bg, L.art.assinatura.color, ...L.art.faixas.map((f) => f.color), ...L.texts.map((t) => t.color)];
    if (L.art.kGigante) cores.push(L.art.kGigante.color);
    if (L.art.botao) cores.push(L.art.botao.color);
    cores.forEach((c) => check(PALETTE.has(c), `${id}: cor fora da paleta ${c}`));
    const a = L.art.assinatura;
    const caixas = [...L.texts.map((t) => ({ ...t, nome: `texto "${t.text.slice(0, 20)}"` })), { x: a.x, y: a.y, w: a.w, h: a.h, nome: 'assinatura' }];
    for (const b of caixas) {
      check(b.x >= F.m && b.x + b.w <= F.w - F.m, `${id}: ${b.nome} fora da margem lateral`);
      check(b.y >= F.area.top && b.y + b.h <= F.area.bottom, `${id}: ${b.nome} fora da área (${b.y}–${b.y + b.h})`);
      L.art.faixas.forEach((fx) => check(!boxTouchesFaixa(b, fx), `${id}: ${b.nome} encosta numa faixa`));
    }
    for (const t of L.texts) {
      const r = ROLES[t.role];
      check(!!r, `${id}: papel desconhecido ${t.role}`);
      const lines = estimateLines(t.text, t.w, t.size * (r.charW + r.spacing));
      check(lines * t.size * r.lh <= t.h + 2, `${id}: texto "${t.text.slice(0, 24)}" não cabe (${lines} linhas)`);
    }
    if (p.photo) check(fs.existsSync(path.join(ROOT, p.photo)), `${id}: foto não existe ${p.photo}`);
  }
  console.log(`${fails.length ? '✗' : '✓'} modelo`);
}

if (roda('arte')) {
  const sharp = require('sharp');
  const { buildFiles } = require('./art');
  (async () => {
    const files = await buildFiles([...designs, ...campanhas]);
    for (const { d, p, L } of all) {
      const id = `${d.id}:${p.id}`;
      const fl = files.get(id);
      const meta = await sharp(fl.arte).metadata();
      check(meta.width === L.w * 2 && meta.height === L.h * 2, `${id}: arte ${meta.width}x${meta.height}`);
      if (L.photo) {
        const m2 = await sharp(fl.foto).metadata();
        check(m2.width === L.photo.w * 2 && m2.height === L.photo.h * 2, `${id}: foto ${m2.width}x${m2.height}`);
      }
    }
    console.log(`${fails.length ? '✗' : '✓'} arte`);
  })().catch((e) => { fails.push(`arte: ${e.message}`); });
}

if (roda('arquivos')) {
  check(['pptx', 'pdf'].includes(KIT_FORMAT), `KIT_FORMAT definido (está ${KIT_FORMAT})`);
  const alvos = [...designs.map((d) => [d, `${d.id}.${KIT_FORMAT}`]), ...campanhas.map((d) => [d, `campanhas/${d.id}.pptx`])];
  for (const [d, nome] of alvos) {
    const file = path.join(OUT_DIR, nome);
    if (!fs.existsSync(file)) { check(false, `falta ${path.relative(ROOT, file)}`); continue; }
    const buf = fs.readFileSync(file).toString('latin1');
    const n = file.endsWith('.pptx')
      ? new Set(buf.match(/ppt\/slides\/slide\d+\.xml/g) || []).size
      : (buf.match(/\/Type\s*\/Page[^s]/g) || []).length;
    check(n === d.pages.length, `${d.id}: ${n} páginas no arquivo (esperado ${d.pages.length})`);
  }
  console.log(`${fails.length ? '✗' : '✓'} arquivos`);
}

const nFails = () => fails.length;
module.exports = { estimateLines, boxTouchesFaixa };

process.on('exit', () => {
  if (nFails()) { console.log(fails.map((f) => `  - ${f}`).join('\n')); process.exitCode = 1; }
});
