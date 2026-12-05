// Geometria compartilhada: K, letras do logo em curvas, formas das peças e teste de área.
const { K_BOX } = require('../marca/k');
const wp = require('../marca/wordmark-paths.json');

const f = (n) => +n.toFixed(3);
const kWidth = (h) => (h * K_BOX.w) / K_BOX.h;

// Letras de `fonte` ('nome' ou 'descritor') com altura de maiúscula `cap` (cm).
// Com `largura`, distribui o espaço entre as letras até o texto ter essa largura.
function run(fonte, cap, largura) {
  const src = wp[fonte];
  const s = cap / src.cap;
  const natural = src.glyphs.reduce((a, g) => a + g.adv, 0) * s;
  const extra = largura ? (largura - natural) / (src.glyphs.length - 1) : 0;
  let cx = 0;
  const glyphs = [];
  for (const g of src.glyphs) {
    if (g.d) glyphs.push({ d: g.d, dx: cx });
    cx += g.adv * s + extra;
  }
  return { s, glyphs, width: largura || natural };
}

const poly = (pts) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const rectD = (x, y, w, h) => poly(rectPts(x, y, w, h));

// Triângulo afastado `o` cm para fora (o > 0) ou para dentro (o < 0), escalando a partir do incentro.
function trianguloOffset(pts, o) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const [A, B, C] = pts;
  const a = d(B, C);
  const b = d(A, C);
  const c = d(A, B);
  const per = a + b + c;
  const I = [(a * A[0] + b * B[0] + c * C[0]) / per, (a * A[1] + b * B[1] + c * C[1]) / per];
  const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
  const k = (area / (per / 2) + o) / (area / (per / 2));
  return pts.map(([x, y]) => [I[0] + (x - I[0]) * k, I[1] + (y - I[1]) * k]);
}

// Vela do wind banner pena: lado do mastro reto à esquerda, topo curvo; `o` afasta para fora.
function penaD(w, h, o = 0) {
  const p = (x, y) => `${f(x)} ${f(y)}`;
  return `M${p(-o, h + o)}L${p(-o, 0.06 * h)}C${p(-o, 0.02 * h - o)} ${p(0.14 * w - 0.3 * o, -o)} ${p(0.36 * w, -o)}`
    + `C${p(0.71 * w + 0.3 * o, -o)} ${p(w + o, 0.08 * h - 0.3 * o)} ${p(w + o, 0.22 * h)}L${p(0.886 * w + o, h + o)}Z`;
}

// Ponto dentro de polígono convexo (borda conta como dentro).
function dentro(pt, pts) {
  let sinal = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const cr = (x2 - x1) * (pt[1] - y1) - (y2 - y1) * (pt[0] - x1);
    if (Math.abs(cr) < 1e-9) continue;
    if (sinal && Math.sign(cr) !== sinal) return false;
    sinal = Math.sign(cr);
  }
  return true;
}

module.exports = { f, kWidth, run, poly, rectPts, rectD, trianguloOffset, penaD, dentro };
