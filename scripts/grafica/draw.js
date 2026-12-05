// Peça → primitivas: caminho SVG + translação + escala + rotação + cor (chave de CORES).
const { SANGRIA } = require('./config');
const { K_PATH, K_BOX } = require('../marca/k');
const { run, rectD, poly } = require('./geometria');

const op = (d, cor, x = 0, y = 0, s = 1, rot = 0) => ({ d, x, y, s, rot, cor });

function faixaD(fx) {
  const d = 0.9 * (fx.y1 - fx.y0); // inclinação do K
  return poly([[fx.x, fx.y0], [fx.x + fx.w, fx.y0], [fx.x + fx.w - d, fx.y1], [fx.x - d, fx.y1]]);
}

function primitivas(peca) {
  const B = SANGRIA + 1;
  const ops = [op(rectD(-B, -B, peca.w + 2 * B, peca.h + 2 * B), peca.fundo)];
  for (const el of peca.els) {
    if (el.tipo === 'faixa') ops.push(op(faixaD(el), el.cor));
    if (el.tipo === 'k') {
      const s = el.h / K_BOX.h;
      ops.push(op(K_PATH, el.cor, el.x - K_BOX.x * s, el.y - K_BOX.y * s, s));
    }
    if (el.tipo === 'texto') {
      const r = run(el.fonte, el.cap, el.largura);
      const x0 = el.align === 'center' ? el.x - r.width / 2 : el.x;
      for (const g of r.glyphs) {
        if (el.rot === -90) ops.push(op(g.d, el.cor, el.x, el.y - g.dx, r.s, -90));
        else ops.push(op(g.d, el.cor, x0 + g.dx, el.y, r.s));
      }
    }
  }
  return ops;
}

module.exports = { primitivas };
