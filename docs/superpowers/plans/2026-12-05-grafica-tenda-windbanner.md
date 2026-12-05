# Tenda 3×3 e wind banner (etapa 3, parte 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gerar os PDFs de gráfica (CMYK, 1:1, sangria, marcas de corte) da tenda 3×3 e do wind banner pena, mais a ficha da gráfica e uma prévia em PNG.

**Architecture:** Cada peça é descrita em dados (medidas em cm, forma, fundo, elementos). `draw.js` transforma a peça em primitivas (caminho + posição + escala + rotação + cor), e dois exportadores desenham essas primitivas: `pdf.js` (pdfkit, CMYK) e `svg.js` (prévia RGB via sharp). O K e as letras vêm dos contornos já usados nos logos, então o PDF não tem fontes.

**Tech Stack:** Node (CommonJS), pdfkit 0.21 (CMYK e cor especial), sharp, `scripts/marca/k.js`, `scripts/marca/wordmark-paths.json`.

**Spec:** `docs/superpowers/specs/2026-12-05-grafica-tenda-windbanner-design.md`

## Global Constraints

- Cores do arquivo de arte: só Laranja C0 M72 Y85 K0, Preto rico C60 M40 Y40 K100, Tom K80 (C0 M0 Y0 K80) e Branco (C0 M0 Y0 K0). Marcas de corte em K100. Contorno de corte em cor especial `CutContour`.
- Sangria 3 cm. Área segura 10 cm (testeira: 4 cm em cima e embaixo). Wind banner: mais 10 cm no lado do mastro.
- Um K por peça. Parede de fundo: K gigante tom sobre tom e o nome escrito. Água do teto e testeira: sem K.
- Só a marca: sem Instagram, site, WhatsApp ou QR code.
- Medidas só em `scripts/grafica/config.js`.
- Branch `feat/grafica`. Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Merge na develop e na main só com o OK do usuário.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `scripts/grafica/config.js` | medidas, sangria, margens, cores CMYK/RGB, pasta de saída |
| `scripts/grafica/geometria.js` | largura do K, letras em curvas, formas (retângulo, triângulo, pena), ponto dentro de polígono |
| `scripts/grafica/pecas.js` | as 4 peças em dados e `bbox(el)` |
| `scripts/grafica/draw.js` | `primitivas(peca)`: peça → lista de caminhos coloridos |
| `scripts/grafica/pdf.js` | `exportPeca`, `exportLeiaMe` |
| `scripts/grafica/svg.js` | `previaSvg`, `renderPrevia` |
| `scripts/grafica/build.js` | gera tudo em `assets/marca/grafica/` |
| `scripts/grafica/test-grafica.js` | grupos `modelo` e `arquivos` |

---

### Task 1: Configuração, peças e teste do modelo

**Files:**
- Create: `scripts/grafica/config.js`, `scripts/grafica/geometria.js`, `scripts/grafica/pecas.js`, `scripts/grafica/test-grafica.js`
- Modify: `package.json` (scripts `grafica` e `test:grafica`)

**Interfaces:**
- Produces: `buildPecas(): Peca[]`, `bbox(el): {x,y,w,h}`, `run(fonte, cap, largura?) → {s, glyphs:[{d,dx}], width}`, `dentro(pt, pts): boolean`, `rectD`, `poly`, `penaD(w,h,o)`, `trianguloOffset(pts,o)`, `kWidth(h)`.
- Peca: `{id, arquivo, nome, qtd, w, h, forma, contorno, corte (path d), sangria (path d), seguro ([x,y][]), fundo (chave de CORES), els}`.
- Elementos: `{tipo:'faixa', x, y0, y1, w, cor}`, `{tipo:'k', x, y, h, cor, grafismo?}`, `{tipo:'texto', fonte:'nome'|'descritor', cap, largura?, x, y (linha de base), align:'start'|'center', rot?: -90, cor}`.

- [ ] **Step 1: Escrever o teste** `scripts/grafica/test-grafica.js`

```js
// Teste da etapa 3 (tenda e wind banner). Uso: node scripts/grafica/test-grafica.js [--so=modelo|arquivos]
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { CM, SANGRIA, MARCA, SEGURO, CORES, REGISTRO, MEDIDAS, OUT_DIR } = require('./config');
const { buildPecas, bbox } = require('./pecas');
const { dentro } = require('./geometria');

const so = (process.argv.find((a) => a.startsWith('--so=')) || '').slice(5);
const falhas = [];
const ok = (cond, msg) => { if (!cond) falhas.push(msg); };

function modelo() {
  const pecas = buildPecas();
  const esperado = {
    agua: ['tenda-teto.pdf', 4, 'laranja', MEDIDAS.agua.base, MEDIDAS.agua.altura],
    testeira: ['tenda-testeira.pdf', 4, 'preto', MEDIDAS.testeira.w, MEDIDAS.testeira.h],
    parede: ['tenda-parede-fundo.pdf', 1, 'preto', MEDIDAS.parede.w, MEDIDAS.parede.h],
    pena: ['wind-banner-pena.pdf', 1, 'laranja', MEDIDAS.pena.w, MEDIDAS.pena.h],
  };
  ok(pecas.length === 4, `4 peças (veio ${pecas.length})`);
  for (const p of pecas) {
    const e = esperado[p.id];
    ok(e, `peça inesperada ${p.id}`);
    if (!e) continue;
    ok(p.arquivo === e[0], `${p.id}: arquivo ${p.arquivo}`);
    ok(p.qtd === e[1], `${p.id}: quantidade ${p.qtd}`);
    ok(p.fundo === e[2], `${p.id}: fundo ${p.fundo}`);
    ok(p.w === e[3] && p.h === e[4], `${p.id}: medida ${p.w}×${p.h}`);
    for (const el of p.els) ok(CORES[el.cor], `${p.id}: cor fora da paleta ${el.cor}`);
    const ks = p.els.filter((el) => el.tipo === 'k').length;
    ok(ks <= 1, `${p.id}: ${ks} Ks na mesma peça`);
    for (const el of p.els) {
      if (el.tipo === 'faixa' || el.grafismo) continue;
      const b = bbox(el);
      const cantos = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
      ok(cantos.every((c) => dentro(c, p.seguro)), `${p.id}: ${el.tipo} ${el.fonte || ''} fora da área segura ${JSON.stringify(b)}`);
    }
  }
  const P = Object.fromEntries(pecas.map((p) => [p.id, p]));
  const nk = (id) => P[id].els.filter((el) => el.tipo === 'k').length;
  ok(nk('parede') === 1 && nk('pena') === 1 && nk('agua') === 0 && nk('testeira') === 0, 'Ks: parede 1, pena 1, água 0, testeira 0');
  const textos = (id) => P[id].els.filter((el) => el.tipo === 'texto').map((el) => el.fonte).join(',');
  ok(textos('testeira') === 'nome', 'testeira só com o nome');
  ok(textos('parede') === 'nome,descritor', 'parede com nome e descritor');
  ok(textos('pena') === 'nome' && P.pena.els.find((el) => el.tipo === 'texto').rot === -90, 'pena com o nome na vertical');
  ok(textos('agua') === '', 'água do teto sem texto');
  const mastro = MEDIDAS.pena.mastro + SEGURO;
  ok(P.pena.els.every((el) => el.tipo === 'faixa' || bbox(el).x >= mastro), 'pena: nada na faixa do mastro');
  ok(P.parede.els.find((el) => el.tipo === 'k').grafismo === true, 'parede: K gigante marcado como grafismo');
  ok(P.agua.contorno && P.pena.contorno && !P.testeira.contorno && !P.parede.contorno, 'contorno de corte só na água e no wind banner');
}

const permitidas = [...Object.values(CORES).map((c) => c.cmyk), REGISTRO].map((c) => c.join(','));

async function arquivos() {
  const pecas = buildPecas();
  for (const nome of [...pecas.map((p) => p.arquivo), 'LEIA-ME-GRAFICA.pdf', 'previa.png']) {
    ok(fs.existsSync(path.join(OUT_DIR, nome)), `falta ${nome}`);
  }
  for (const p of pecas) {
    const file = path.join(OUT_DIR, p.arquivo);
    if (!fs.existsSync(file)) continue;
    const pdf = fs.readFileSync(file, 'latin1');
    const mb = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    const W = (p.w + 2 * (SANGRIA + MARCA)) * CM;
    const H = (p.h + 2 * (SANGRIA + MARCA)) * CM;
    ok(mb && Math.abs(+mb[1] - W) < 0.5 && Math.abs(+mb[2] - H) < 0.5,
      `${p.arquivo}: página ${mb ? mb.slice(1).join('×') : '?'} pt, esperado ${W.toFixed(1)}×${H.toFixed(1)}`);
    const usadas = new Set([...pdf.matchAll(/\/DeviceCMYK (?:cs|CS)\s+([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) (?:scn|SCN)\b/g)]
      .map((m) => m.slice(1, 5).map((v) => Math.round(+v * 100)).join(',')));
    ok(usadas.size > 0, `${p.arquivo}: nenhuma cor CMYK encontrada`);
    for (const u of usadas) ok(permitidas.includes(u), `${p.arquivo}: cor fora da tabela ${u}`);
    ok(!/\/DeviceRGB (cs|CS)\b|[\d.]+ [\d.]+ [\d.]+ (rg|RG)\b/.test(pdf), `${p.arquivo}: usa cor RGB`);
    ok(!pdf.includes('/Font'), `${p.arquivo}: tem fonte (o texto deveria estar em curvas)`);
    ok(pdf.includes('/CutContour') === !!p.contorno, `${p.arquivo}: contorno de corte ${p.contorno ? 'faltando' : 'sobrando'}`);
  }
  const prev = path.join(OUT_DIR, 'previa.png');
  if (fs.existsSync(prev)) {
    const m = await sharp(prev).metadata();
    ok(m.width > 1000 && m.height > 1000, `previa.png pequena (${m.width}×${m.height})`);
  }
}

(async () => {
  for (const [nome, fn] of Object.entries({ modelo, arquivos })) {
    if (so && so !== nome) continue;
    const antes = falhas.length;
    await fn();
    console.log(`${falhas.length === antes ? '✓' : '✗'} ${nome}`);
  }
  if (falhas.length) {
    falhas.forEach((m) => console.log(`  - ${m}`));
    process.exit(1);
  }
})();
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node scripts/grafica/test-grafica.js --so=modelo`
Expected: erro `Cannot find module './config'`.

- [ ] **Step 3: Criar `scripts/grafica/config.js`**

```js
// Configuração dos arquivos de gráfica. Trocar o gabarito da gráfica = mudar só MEDIDAS.
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(ROOT, 'assets/marca/grafica');
const CM = 72 / 2.54; // pontos por centímetro
const SANGRIA = 3; // cm
const MARCA = 2; // cm fora da sangria para as marcas de corte
const SEGURO = 10; // cm sem texto nem logo a partir do corte

const CORES = {
  laranja: { cmyk: [0, 72, 85, 0], rgb: '#ff6b35', nome: 'Laranja K', pantone: 'Pantone 1645 C' },
  preto: { cmyk: [60, 40, 40, 100], rgb: '#1a1a1a', nome: 'Preto Carbono (preto rico)' },
  tom: { cmyk: [0, 0, 0, 80], rgb: '#262626', nome: 'K gigante tom sobre tom' },
  branco: { cmyk: [0, 0, 0, 0], rgb: '#ffffff', nome: 'Branco (sem tinta)' },
};
const REGISTRO = [0, 0, 0, 100]; // marcas de corte e textos da ficha

const MEDIDAS = {
  agua: { base: 300, altura: 180 }, // altura inclinada, do beiral ao pico
  testeira: { w: 300, h: 25, seguroY: 4 },
  parede: { w: 300, h: 200 },
  pena: { w: 70, h: 250, mastro: 10 },
};

module.exports = { ROOT, OUT_DIR, CM, SANGRIA, MARCA, SEGURO, CORES, REGISTRO, MEDIDAS };
```

- [ ] **Step 4: Criar `scripts/grafica/geometria.js`**

```js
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
```

- [ ] **Step 5: Criar `scripts/grafica/pecas.js`**

```js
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
```

- [ ] **Step 6: Scripts no `package.json`** (depois de `"test:kit"`)

```json
    "grafica": "node scripts/grafica/build.js",
    "test:grafica": "node scripts/grafica/test-grafica.js"
```

- [ ] **Step 7: Rodar e ver passar**

Run: `node scripts/grafica/test-grafica.js --so=modelo`
Expected: `✓ modelo`

- [ ] **Step 8: Commit**

```bash
git add scripts/grafica/config.js scripts/grafica/geometria.js scripts/grafica/pecas.js scripts/grafica/test-grafica.js package.json
git commit -m "feat(grafica): peças da tenda e do wind banner em dados, com teste"
```

---

### Task 2: Primitivas e exportador PDF em CMYK

**Files:**
- Create: `scripts/grafica/draw.js`, `scripts/grafica/pdf.js`, `scripts/grafica/build.js`

**Interfaces:**
- Consumes: `buildPecas()`, `run`, `rectD`, `poly`, `K_PATH`, `K_BOX`, `CORES`.
- Produces: `primitivas(peca): {d, x, y, s, rot, cor}[]`; `exportPeca(peca, file): Promise`; `exportLeiaMe(pecas, file): Promise` (Task 3).

- [ ] **Step 1: Rodar o grupo `arquivos` e ver falhar**

Run: `node scripts/grafica/test-grafica.js --so=arquivos`
Expected: `✗ arquivos` com `falta tenda-teto.pdf` etc.

- [ ] **Step 2: Criar `scripts/grafica/draw.js`**

```js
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
```

- [ ] **Step 3: Criar `scripts/grafica/pdf.js`** (só `exportPeca` nesta task)

```js
// PDFs de gráfica: escala 1:1, CMYK, sangria, marcas de corte e contorno em cor especial.
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { CM, SANGRIA, MARCA, CORES, REGISTRO } = require('./config');
const { primitivas } = require('./draw');

const OFF = SANGRIA + MARCA;
const FINO = 0.25 / CM; // 0,25 pt

function salvar(doc, file) {
  return new Promise((resolve, reject) => {
    const st = fs.createWriteStream(file);
    st.on('finish', resolve);
    st.on('error', reject);
    doc.pipe(st);
    doc.end();
  });
}

function marcasDeCorte(doc, w, h) {
  const ini = SANGRIA + 0.3;
  doc.save().lineWidth(FINO);
  for (const x of [0, w]) {
    for (const y of [0, h]) {
      const sx = x === 0 ? -1 : 1;
      const sy = y === 0 ? -1 : 1;
      doc.moveTo(x + sx * ini, y).lineTo(x + sx * OFF, y);
      doc.moveTo(x, y + sy * ini).lineTo(x, y + sy * OFF);
    }
  }
  doc.stroke(REGISTRO).restore();
}

function exportPeca(peca, file) {
  const doc = new PDFDocument({
    size: [(peca.w + 2 * OFF) * CM, (peca.h + 2 * OFF) * CM],
    margin: 0,
    compress: false,
    info: { Title: `${peca.nome} – Karina Franzin`, Author: 'Karina Franzin – Assessoria de Corrida' },
  });
  doc.translate(OFF * CM, OFF * CM).scale(CM); // daqui em diante, centímetros
  doc.save();
  doc.path(peca.sangria).clip();
  for (const o of primitivas(peca)) {
    doc.save().translate(o.x, o.y);
    if (o.rot) doc.rotate(o.rot, { origin: [0, 0] });
    if (o.s !== 1) doc.scale(o.s);
    doc.path(o.d).fill(CORES[o.cor].cmyk);
    doc.restore();
  }
  doc.restore();
  marcasDeCorte(doc, peca.w, peca.h);
  if (peca.contorno) {
    doc.addSpotColor('CutContour', 0, 100, 0, 0);
    doc.save().lineWidth(FINO).path(peca.corte).stroke('CutContour').restore();
  }
  return salvar(doc, file);
}

module.exports = { exportPeca };
```

- [ ] **Step 4: Criar `scripts/grafica/build.js`** (versão inicial, só as peças)

```js
// Gera os arquivos de gráfica em assets/marca/grafica/. Uso: npm run grafica
const fs = require('fs');
const path = require('path');
const { OUT_DIR } = require('./config');
const { buildPecas } = require('./pecas');
const { exportPeca } = require('./pdf');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const pecas = buildPecas();
  for (const p of pecas) {
    await exportPeca(p, path.join(OUT_DIR, p.arquivo));
    console.log(`✓ ${p.arquivo}`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 5: Gerar e testar**

Run: `node scripts/grafica/build.js && node scripts/grafica/test-grafica.js`
Expected: `✓ modelo`; `✗ arquivos` só com `falta LEIA-ME-GRAFICA.pdf` e `falta previa.png`. Qualquer outra falha (MediaBox, cor fora da tabela, RGB, /Font, CutContour) deve ser corrigida aqui.

- [ ] **Step 6: Commit**

```bash
git add scripts/grafica/draw.js scripts/grafica/pdf.js scripts/grafica/build.js
git commit -m "feat(grafica): PDFs das peças em CMYK, com sangria, marcas e contorno de corte"
```

---

### Task 3: Prévia em PNG e ficha da gráfica

**Files:**
- Create: `scripts/grafica/svg.js`
- Modify: `scripts/grafica/pdf.js` (acrescentar `exportLeiaMe`), `scripts/grafica/build.js`

- [ ] **Step 1: Criar `scripts/grafica/svg.js`**

```js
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
```

- [ ] **Step 2: Acrescentar `exportLeiaMe` em `scripts/grafica/pdf.js`** (antes do `module.exports`, e exportar)

```js
const fmt = (n) => String(+n.toFixed(1)).replace('.', ',');

function exportLeiaMe(pecas, file) {
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'Arquivos para a gráfica – Karina Franzin' } });
  doc.fillColor(REGISTRO);
  doc.font('Helvetica-Bold').fontSize(16).text('Karina Franzin – Assessoria de Corrida');
  doc.font('Helvetica').fontSize(11).text('Arquivos para impressão: tenda sanfonada 3×3 m e wind banner pena').moveDown();

  doc.font('Helvetica-Bold').text('Peças');
  doc.font('Helvetica');
  for (const p of pecas) {
    doc.text(`• ${p.nome} — arquivo ${p.arquivo}`);
    doc.text(`   Medida final ${fmt(p.w)} × ${fmt(p.h)} cm · com sangria ${fmt(p.w + 2 * SANGRIA)} × ${fmt(p.h + 2 * SANGRIA)} cm · imprimir ${p.qtd}×`);
  }
  doc.moveDown();

  doc.font('Helvetica-Bold').text('Cores (CMYK)');
  doc.font('Helvetica');
  for (const c of Object.values(CORES)) {
    const [C, M, Y, K] = c.cmyk;
    doc.text(`• ${c.nome}: C${C} M${M} Y${Y} K${K}${c.pantone ? ` · referência ${c.pantone}` : ''}`);
  }
  doc.moveDown();

  doc.font('Helvetica-Bold').text('Observações');
  doc.font('Helvetica');
  [
    'Sangria de 3 cm em todos os lados; marcas de corte fora da sangria.',
    'Água do teto e wind banner: o contorno de corte está na cor especial "CutContour" (não imprimir).',
    'Escala 1:1, arquivo vetorial, letras convertidas em curvas.',
    'Wind banner: impressão em uma face (o verso mostra a arte espelhada).',
    'Medidas padrão de mercado: confirme com o gabarito da gráfica antes de imprimir.',
    'Peça uma prova de cor no mesmo tecido antes da tiragem.',
  ].forEach((t) => doc.text(`• ${t}`));
  return salvar(doc, file);
}
```

E trocar a última linha por `module.exports = { exportPeca, exportLeiaMe };`

- [ ] **Step 3: `build.js` final**

```js
// Gera os arquivos de gráfica em assets/marca/grafica/. Uso: npm run grafica
const fs = require('fs');
const path = require('path');
const { OUT_DIR } = require('./config');
const { buildPecas } = require('./pecas');
const { exportPeca, exportLeiaMe } = require('./pdf');
const { renderPrevia } = require('./svg');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const pecas = buildPecas();
  for (const p of pecas) {
    await exportPeca(p, path.join(OUT_DIR, p.arquivo));
    console.log(`✓ ${p.arquivo}`);
  }
  await exportLeiaMe(pecas, path.join(OUT_DIR, 'LEIA-ME-GRAFICA.pdf'));
  console.log('✓ LEIA-ME-GRAFICA.pdf');
  await renderPrevia(pecas, path.join(OUT_DIR, 'previa.png'));
  console.log('✓ previa.png');
})().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 4: Gerar e testar**

Run: `npm run grafica && npm run test:grafica`
Expected: `✓ modelo`, `✓ arquivos`.

- [ ] **Step 5: Commit**

```bash
git add scripts/grafica/svg.js scripts/grafica/pdf.js scripts/grafica/build.js
git commit -m "feat(grafica): prévia em PNG e ficha para a gráfica"
```

---

### Task 4: Conferir os arquivos e mostrar ao usuário

- [ ] **Step 1:** Abrir `assets/marca/grafica/previa.png` e conferir: teto laranja com as faixas brancas no canto inferior direito; testeira preta com o nome centralizado; parede preta com o K tom sobre tom cortado à direita e o nome com o descritor à esquerda; wind banner laranja com o K no alto e o nome subindo na vertical.
- [ ] **Step 2:** Abrir cada PDF de peça e conferir que bate com a prévia (rotação do nome no wind banner, K inteiro, marcas de corte nos cantos, contorno de corte na água e no wind banner).
- [ ] **Step 3:** Se algo estiver errado, corrigir nas posições de `pecas.js`, gerar de novo e rodar `npm run test:grafica`.
- [ ] **Step 4:** Mandar `previa.png` e os PDFs ao usuário (SendUserFile).
- [ ] **Step 5: Commit dos arquivos gerados**

```bash
git add assets/marca/grafica
git commit -m "feat(grafica): arquivos da tenda e do wind banner gerados"
```

---

### Task 5: Manual, memória e fechamento

**Files:**
- Modify: `MANUAL_DE_MARCA.md` (nova seção depois da `### G. Modelos no Canva (Instagram)`)

- [ ] **Step 1: Seção no manual**

```markdown
### H. Materiais de gráfica (tenda e wind banner)

Arquivos prontos em `assets/marca/grafica/`: teto e testeira da tenda 3×3 (imprimir 4× cada), parede de fundo, wind banner pena, a ficha `LEIA-ME-GRAFICA.pdf` (mande junto) e a `previa.png`.

**Cores de impressão:** Laranja C0 M72 Y85 K0 (referência Pantone 1645 C) · Preto rico C60 M40 Y40 K100 · K gigante tom sobre tom K80 · Branco sem tinta.

**Antes de imprimir:** confirme as medidas com o gabarito da gráfica e peça uma prova de cor no mesmo tecido.

**Mudou o gabarito?** Troque as medidas em `scripts/grafica/config.js` e rode `npm run grafica`.
```

- [ ] **Step 2: Rodar todos os testes**

Run: `npm run test:grafica && node scripts/kit/test-kit.js && npm test && npm run test:marca`
Expected: tudo passando.

- [ ] **Step 3: Commit e push do branch**

```bash
git add MANUAL_DE_MARCA.md
git commit -m "docs(marca): materiais de gráfica no manual"
git push -u origin feat/grafica
```

- [ ] **Step 4:** Atualizar a memória `identidade-visual.md` (etapa 3 parte 1 feita, `npm run grafica`, medidas provisórias até o gabarito) e a linha do `MEMORY.md`.
- [ ] **Step 5:** Perguntar ao usuário se pode juntar na develop e na main (finishing-a-development-branch).
