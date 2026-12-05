// Camada de arte fixa (fundo, K gigante, faixas, botão, assinatura) e foto recortada.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { BUILD_DIR, NOME_CAP } = require('./config');
const { layoutPage } = require('./layouts');
const { K_PATH, K_BOX } = require('../marca/k');
const wp = require('../marca/wordmark-paths.json');

const f = (n) => +n.toFixed(2);

function kAt(x, y, h, color) {
  const s = h / K_BOX.h;
  return `<path transform="translate(${f(x - K_BOX.x * s)} ${f(y - K_BOX.y * s)}) scale(${+s.toFixed(5)})" d="${K_PATH}" fill="${color}"/>`;
}

function nomeAt(x, baseline, color) {
  const s = NOME_CAP / wp.nome.cap;
  let cx = 0;
  const parts = [];
  for (const g of wp.nome.glyphs) {
    if (g.d) parts.push(`<path transform="translate(${f(cx)} 0) scale(${+s.toFixed(5)})" d="${g.d}"/>`);
    cx += g.adv * s;
  }
  return `<g transform="translate(${f(x)} ${f(baseline)})" fill="${color}">${parts.join('')}</g>`;
}

function faixa(fx) {
  const d = 0.9 * (fx.y1 - fx.y0);
  return `<polygon points="${f(fx.x)},${fx.y0} ${f(fx.x + fx.w)},${fx.y0} ${f(fx.x + fx.w - d)},${fx.y1} ${f(fx.x - d)},${fx.y1}" fill="${fx.color}"/>`;
}

function artSvg(L) {
  const a = L.art;
  const body = [`<rect width="${L.w}" height="${L.h}" fill="${a.bg}"/>`];
  if (a.kGigante) body.push(kAt(a.kGigante.x, a.kGigante.y, a.kGigante.h, a.kGigante.color));
  a.faixas.forEach((fx) => body.push(faixa(fx)));
  if (a.botao) body.push(`<rect x="${a.botao.x}" y="${a.botao.y}" width="${a.botao.w}" height="${a.botao.h}" rx="12" fill="${a.botao.color}"/>`);
  const s = a.assinatura;
  body.push(s.tipo === 'nome' ? nomeAt(s.x, s.y + s.h, s.color) : kAt(s.x, s.y, s.h, s.color));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L.w}" height="${L.h}" viewBox="0 0 ${L.w} ${L.h}">${body.join('')}</svg>`;
}

async function renderArt(L, file) {
  await sharp(Buffer.from(artSvg(L)), { density: 144 }).resize(L.w * 2, L.h * 2).png().toFile(file);
}

async function preparePhoto(L, file) {
  await sharp(L.photo.src).resize(L.photo.w * 2, L.photo.h * 2, { fit: 'cover', position: 'attention' }).jpeg({ quality: 85 }).toFile(file);
}

async function buildFiles(designs) {
  fs.mkdirSync(BUILD_DIR, { recursive: true });
  const out = new Map();
  for (const d of designs) {
    for (const p of d.pages) {
      const L = layoutPage(p, d.format);
      const base = path.join(BUILD_DIR, `${d.id}-${p.id}`);
      const fl = { arte: `${base}-arte.png`, foto: L.photo ? `${base}-foto.jpg` : null };
      await renderArt(L, fl.arte);
      if (L.photo) await preparePhoto(L, fl.foto);
      out.set(`${d.id}:${p.id}`, fl);
    }
  }
  return out;
}

module.exports = { artSvg, renderArt, preparePhoto, buildFiles };
