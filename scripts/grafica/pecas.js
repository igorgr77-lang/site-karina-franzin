// As peças da tenda 3×3 e do wind banner pena, em centímetros (origem no canto do corte final).
const { MEDIDAS, SANGRIA, SEGURO } = require('./config');
const { kWidth, run, poly, rectPts, rectD, trianguloOffset, penaD } = require('./geometria');

const sangriaRect = (w, h) => rectD(-SANGRIA, -SANGRIA, w + 2 * SANGRIA, h + 2 * SANGRIA);

function agua() {
  const { base: w, altura: h } = MEDIDAS.agua;
  const pts = [[0, h], [w, h], [w / 2, 0]];
  const y1 = h + SANGRIA + 1;
  return {
    id: 'agua', arquivo: 'tenda-teto.pdf', nome: 'Tenda 3×3 – água do teto', qtd: 4, w, h,
    forma: 'triangulo', contorno: true,
    corte: poly(pts), sangria: poly(trianguloOffset(pts, SANGRIA)), seguro: trianguloOffset(pts, -SEGURO),
    fundo: 'laranja',
    els: [
      { tipo: 'faixa', x: 0.833 * w, y0: 0.556 * h, y1, w: 10, cor: 'branco' },
      { tipo: 'faixa', x: 0.893 * w, y0: 0.556 * h, y1, w: 5, cor: 'branco' },
    ],
  };
}

function testeira() {
  const { w, h, seguroY } = MEDIDAS.testeira;
  const cap = 12;
  return {
    id: 'testeira', arquivo: 'tenda-testeira.pdf', nome: 'Tenda 3×3 – testeira', qtd: 4, w, h,
    forma: 'rect', contorno: false,
    corte: rectD(0, 0, w, h), sangria: sangriaRect(w, h), seguro: rectPts(SEGURO, seguroY, w - 2 * SEGURO, h - 2 * seguroY),
    fundo: 'preto',
    els: [{ tipo: 'texto', fonte: 'nome', cap, x: w / 2, y: (h + cap) / 2, align: 'center', cor: 'branco' }],
  };
}

function parede() {
  const { w, h } = MEDIDAS.parede;
  const kH = 1.1 * h;
  const capNome = 18;
  return {
    id: 'parede', arquivo: 'tenda-parede-fundo.pdf', nome: 'Tenda 3×3 – parede de fundo', qtd: 1, w, h,
    forma: 'rect', contorno: false,
    corte: rectD(0, 0, w, h), sangria: sangriaRect(w, h), seguro: rectPts(SEGURO, SEGURO, w - 2 * SEGURO, h - 2 * SEGURO),
    fundo: 'preto',
    els: [
      { tipo: 'k', grafismo: true, x: w - kWidth(kH) * 0.6, y: h - kH * 0.75, h: kH, cor: 'tom' },
      { tipo: 'texto', fonte: 'nome', cap: capNome, x: 25, y: 60, align: 'start', cor: 'branco' },
      { tipo: 'texto', fonte: 'descritor', cap: 6, largura: run('nome', capNome).width, x: 25, y: 70, align: 'start', cor: 'laranja' },
    ],
  };
}

function pena() {
  const { w, h, mastro } = MEDIDAS.pena;
  const m = mastro + SEGURO;
  return {
    id: 'pena', arquivo: 'wind-banner-pena.pdf', nome: 'Wind banner pena', qtd: 1, w, h,
    forma: 'pena', contorno: true,
    corte: penaD(w, h), sangria: penaD(w, h, SANGRIA),
    seguro: [[m, 0.06 * h], [0.69 * w, 0.06 * h], [0.77 * w, 0.13 * h], [0.84 * w, 0.28 * h], [0.886 * w - SEGURO, h - SEGURO], [m, h - SEGURO]],
    fundo: 'laranja',
    els: [
      { tipo: 'k', x: 27, y: 18, h: 28, cor: 'branco' },
      { tipo: 'texto', fonte: 'nome', cap: 20, x: 44, y: h - 14, align: 'start', rot: -90, cor: 'branco' },
    ],
  };
}

// Caixa ocupada por um K ou texto (para conferir a área segura).
function bbox(el) {
  if (el.tipo === 'k') return { x: el.x, y: el.y, w: kWidth(el.h), h: el.h };
  const r = run(el.fonte, el.cap, el.largura);
  if (el.rot === -90) return { x: el.x - el.cap, y: el.y - r.width, w: el.cap, h: r.width };
  const x = el.align === 'center' ? el.x - r.width / 2 : el.x;
  return { x, y: el.y - el.cap, w: r.width, h: el.cap };
}

const buildPecas = () => [agua(), testeira(), parede(), pena()];

module.exports = { buildPecas, bbox };
