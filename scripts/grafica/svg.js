// Prévia da tenda montada (vista de frente) e do wind banner, em PNG.
const sharp = require('sharp');
const { CORES } = require('./config');
const { primitivas } = require('./draw');
const { f } = require('./geometria');

const opSvg = (o) => `<path transform="translate(${f(o.x)} ${f(o.y)})${o.rot ? ` rotate(${o.rot})` : ''}${o.s !== 1 ? ` scale(${+o.s.toFixed(6)})` : ''}" d="${o.d}" fill="${CORES[o.cor].rgb}"/>`;

const pecaSvg = (peca, id) => `<clipPath id="${id}"><path d="${peca.corte}"/></clipPath>`
  + `<g clip-path="url(#${id})">${primitivas(peca).map(opSvg).join('')}</g>`;

function previaSvg(pecas) {
  const { agua, testeira, parede, pena } = Object.fromEntries(pecas.map((p) => [p.id, p]));
  const x0 = 40;
  const topo = 40;
  const achata = 0.6; // o teto visto de frente parece mais baixo
  const yTest = topo + agua.h * achata;
  const yParede = yTest + testeira.h;
  const chao = yParede + parede.h + 10;
  const xPena = x0 + agua.w + 60;
  const yPena = chao - pena.h - 30;
  const W = xPena + pena.w + 40;
  const H = chao + 30;
  const px = 4;
  const cinza = '#888780';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * px}" height="${H * px}" viewBox="0 0 ${W} ${H}">`
    + `<rect width="${W}" height="${H}" fill="#f5f5f5"/>`
    + `<rect x="0" y="${chao}" width="${W}" height="${H - chao}" fill="#e0ded6"/>`
    + `<g transform="translate(${x0 + (agua.w - parede.w) / 2} ${yParede})">${pecaSvg(parede, 'c1')}</g>`
    + `<g transform="translate(${x0} ${topo}) scale(1 ${achata})">${pecaSvg(agua, 'c2')}</g>`
    + `<g transform="translate(${x0 + (agua.w - testeira.w) / 2} ${yTest})">${pecaSvg(testeira, 'c3')}</g>`
    + `<rect x="${x0 - 3}" y="${yTest}" width="3" height="${chao - yTest}" fill="${cinza}"/>`
    + `<rect x="${x0 + agua.w}" y="${yTest}" width="3" height="${chao - yTest}" fill="${cinza}"/>`
    + `<rect x="${xPena - 2}" y="${yPena - 5}" width="2" height="${chao - yPena + 5}" fill="${cinza}"/>`
    + `<g transform="translate(${xPena} ${yPena})">${pecaSvg(pena, 'c4')}</g>`
    + '</svg>';
}

async function renderPrevia(pecas, file) {
  await sharp(Buffer.from(previaSvg(pecas))).png().toFile(file);
}

module.exports = { previaSvg, renderPrevia };
