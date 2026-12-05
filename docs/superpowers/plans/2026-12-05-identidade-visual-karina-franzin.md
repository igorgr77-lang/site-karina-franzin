# Identidade visual Karina Franzin — Etapa 1: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** criar os logos vetoriais da marca, a página `/marca/` e aplicar a identidade no site, tudo testável localmente antes de publicar.

**Architecture:** scripts Node em `scripts/marca/` geram os SVGs a partir da geometria do K, das letras do selo e dos contornos da Barlow Condensed (extraídos uma vez com fontTools em Python). O `sharp` exporta os PNGs e ícones. Outro script aplica o logo, as fontes e o favicon nos HTMLs. A página `/marca/` é HTML/CSS/JS estático. Um script de verificação (`test-marca.js`) serve de teste para cada tarefa.

**Tech Stack:** Node 24 + `sharp` (já instalado), Python 3 + `fontTools` 4.69 (já instalado), HTML/CSS/JS estático, Google Fonts.

**Spec:** `docs/superpowers/specs/2026-12-05-identidade-visual-karina-franzin-design.md`

## Global Constraints

- Nada é publicado: sem `git push`, sem merge em `develop` ou `main`. Commits só no branch local `feat/identidade-visual`.
- Nunca editar nem incluir em commit: `percursos/index.html`, `percursos/corrida-de-rua-de-moncoes/index.html`, `percursos/corrida-no-lago-assary-votuporanga/index.html`.
- Cores: Laranja K `#ff6b35`, Preto Carbono `#1a1a1a`, Branco `#ffffff`, apoio `#f5f5f5` e `#555555`. Sem `#f7931e` e sem degradê na marca.
- Descritor: **Assessoria de Corrida** (nunca "Treinadora de Corrida" ou "Assessoria Esportiva").
- Fontes: Barlow Condensed (títulos, descritores, números) e Inter (texto).
- Sem setas (») em nenhum arquivo.
- Arquivos de logo sem `<text>`: tudo em `<path>`.
- Textos visíveis em português do Brasil.
- Downloads da internet só com permissão explícita do usuário (Task 3).

---

## Mapa de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `scripts/marca/config.js` | caminhos, lista de SVGs, páginas excluídas, varredura de HTML |
| `scripts/marca/k.js` | geometria do K |
| `scripts/marca/glyphs.js` | letras do selo (traços) |
| `scripts/marca/text-to-path.py` | extrai os contornos da Barlow Condensed para JSON |
| `scripts/marca/wordmark-paths.json` | contornos gerados (versionado) |
| `scripts/marca/fonts/` | TTFs da Barlow Condensed + `OFL.txt` |
| `scripts/marca/build-logos.js` | gera os 14 SVGs em `assets/marca/` |
| `scripts/marca/export-png.js` | PNGs, ícones, arquivos antigos e manifest |
| `scripts/marca/apply-site.js` | troca logo do topo, fontes e favicon nos HTMLs |
| `scripts/marca/test-marca.js` | verificações por grupo (`logos`, `wordmarks`, `png`, `site`, `pagina`, `manual`) |
| `assets/marca/*.svg`, `assets/marca/png/*.png` | arquivos da marca |
| `marca/index.html`, `marca/assets/marca.css`, `marca/assets/marca.js` | página do manual |
| `css/styles.css` | variáveis da marca, logo do topo, fonte dos títulos |
| `admin/index.html` | link "Manual da marca" |
| `MANUAL_DE_MARCA.md` | manual em texto atualizado |

---

### Task 1: branch, configuração e script de verificação

**Files:**
- Create: `scripts/marca/config.js`, `scripts/marca/test-marca.js`
- Modify: `package.json` (scripts)

**Interfaces:**
- Produces: `config.js` exporta `ROOT`, `MARCA_DIR`, `LOGOS`, `WORDMARKS`, `ALL_SVGS`, `PNG_SIZES`, `SKIP_HTML`, `listHtml()`. `test-marca.js [grupo...]` sai com código 1 se algum grupo falhar.

- [ ] **Step 1: criar o branch**

```bash
git switch -c feat/identidade-visual
git status --short
```
Esperado: branch novo. Os três arquivos de `percursos/` aparecem como `M` (alterações do usuário, que não são tocadas).

- [ ] **Step 2: criar `scripts/marca/config.js`**

```js
// Configuração compartilhada dos scripts da marca.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const MARCA_DIR = path.join(ROOT, 'assets', 'marca');

const LOGOS = [
  'kf-k-laranja', 'kf-k-preto', 'kf-k-branco',
  'kf-k-branco-sobre-laranja', 'kf-k-branco-sobre-preto',
  'kf-selo-colorido', 'kf-selo-preto', 'kf-selo-branco',
];
const WORDMARKS = [
  'kf-horizontal-claro', 'kf-horizontal-escuro', 'kf-horizontal-laranja',
  'kf-vertical-claro', 'kf-vertical-escuro', 'kf-vertical-laranja',
];
const ALL_SVGS = [...LOGOS, ...WORDMARKS];
const PNG_SIZES = [512, 1024];

// Páginas com alterações do usuário ainda não commitadas: não tocar.
const SKIP_HTML = new Set([
  'percursos/index.html',
  'percursos/corrida-de-rua-de-moncoes/index.html',
  'percursos/corrida-no-lago-assary-votuporanga/index.html',
]);

const IGNORE_DIRS = new Set([
  'node_modules', '.git', 'scratch', 'modelofrontend', 'portifolio', 'admin',
  'artigos-rascunhos', 'skills', 'agent', 'docs', 'cloudflare-worker', 'marca', 'scripts',
]);

function listHtml(dir = ROOT, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!IGNORE_DIRS.has(e.name)) listHtml(full, out);
    } else if (e.name.endsWith('.html')) {
      out.push(path.relative(ROOT, full).split(path.sep).join('/'));
    }
  }
  return out;
}

module.exports = { ROOT, MARCA_DIR, LOGOS, WORDMARKS, ALL_SVGS, PNG_SIZES, SKIP_HTML, listHtml };
```

- [ ] **Step 3: criar `scripts/marca/test-marca.js`**

```js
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
    const want = { 'favicon.png': '512x512', 'apple-touch-icon.png': '180x180',
      'assets/img/KarinaFranzin80.webp': '80x84', 'assets/img/logoKarinaFranzin.png': '350x368',
      'assets/img/logo.jpg': '1080x1136', 'assets/marca/png/kf-selo-colorido-perfil-1080.png': '1080x1080' };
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
      if (h.includes('KarinaFranzin80.webp')) errs.push(`${rel}: ainda usa o selo de 80px`);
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
    else { const js = read('marca/assets/marca.js'); for (const n of ALL_SVGS) if (!js.includes(`'${n}'`)) errs.push(`marca.js sem ${n}`); }
    if (read('sitemap.xml').includes('/marca')) errs.push('sitemap inclui /marca');
    if (!read('admin/index.html').includes('href="/marca/"')) errs.push('admin sem link para /marca/');
    return errs;
  },
  manual() {
    const errs = [];
    const m = read('MANUAL_DE_MARCA.md');
    for (const t of ['Assessoria de Corrida', '/marca/', 'Barlow Condensed', 'kf-horizontal-escuro.svg']) if (!m.includes(t)) errs.push(`manual sem "${t}"`);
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
    if (errs.length) { fail++; console.log(`✗ ${g}`); errs.slice(0, 15).forEach((e) => console.log(`   - ${e}`)); if (errs.length > 15) console.log(`   … e mais ${errs.length - 15}`); }
    else console.log(`✓ ${g}`);
  }
  process.exit(fail ? 1 : 0);
})();
```

- [ ] **Step 4: adicionar scripts ao `package.json`**

No objeto `"scripts"`, depois de `"test": ...`, acrescentar:
```json
    "marca": "node scripts/marca/build-logos.js && node scripts/marca/export-png.js",
    "test:marca": "node scripts/marca/test-marca.js"
```

- [ ] **Step 5: rodar e confirmar que todos os grupos falham**

Run: `node scripts/marca/test-marca.js`
Esperado: `✗` nos seis grupos (logos, wordmarks, png, site, pagina, manual), saída com código 1.

- [ ] **Step 6: commit**

```bash
git add scripts/marca/config.js scripts/marca/test-marca.js package.json docs/superpowers/specs/2026-12-05-identidade-visual-karina-franzin-design.md docs/superpowers/plans/2026-12-05-identidade-visual-karina-franzin.md
git commit -m "chore(marca): especificação, plano e verificações da identidade visual"
```

---

### Task 2: K e selo em vetor (com aprovação do usuário)

> **Mudança durante a execução (aprovada pelo usuário em 2026-12-05):** as letras desenhadas à mão (`glyphs.js`) foram rejeitadas. O texto do selo passou a usar a Barlow Condensed (Bold no nome, SemiBold no descritor) via `wordmark-paths.json` (chave `seloNome` + `descritor`), e `glyphs.js` foi removido. Por isso as Tasks 2 e 3 foram concluídas juntas, num só commit. `arcText(run, {r, top, spanDeg, track, color})` recebe um bloco de letras da fonte e um `track` em unidades da fonte (topo: 144°/230, base: 148°/200).

**Files:**
- Create: `scripts/marca/k.js`, `scripts/marca/glyphs.js`, `scripts/marca/build-logos.js`
- Create (gerados): `assets/marca/kf-k-*.svg` (5), `assets/marca/kf-selo-*.svg` (3)

**Interfaces:**
- Consumes: `MARCA_DIR` de `config.js`.
- Produces: `k.js` exporta `K_PATH` (string), `K_BOX` `{x,y,w,h}`. `glyphs.js` exporta `G` (mapa letra → `{w, d}`), `GH` (140), `GSW` (24). `build-logos.js` gera os SVGs. Gera horizontal e vertical só se `wordmark-paths.json` existir (Task 3).

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js logos`
Esperado: `✗ logos` com "falta assets/marca/kf-k-laranja.svg".

- [ ] **Step 2: criar `scripts/marca/k.js`**

```js
// Geometria do K, a partir do arquivo de 1080px enviado pelo usuário
// (linhas endireitadas, metades simétricas em y=540, braços paralelos, inclinação dx/dy = 0,9).
const K_PATH = 'M294 192H428V353.3L294 502Z M294 888H428V726.7L294 578Z M613 192H788L475 540L788 888H613L300 540Z';
const K_PARTS = {
  p1: 'M294 192H428V353.3L294 502Z',
  p2: 'M294 888H428V726.7L294 578Z',
  p3: 'M613 192H788L475 540L788 888H613L300 540Z',
};
const K_BOX = { x: 294, y: 192, w: 494, h: 696 };
module.exports = { K_PATH, K_PARTS, K_BOX };
```

- [ ] **Step 3: criar `scripts/marca/glyphs.js`**

```js
// Letras do selo: traços geométricos (A sem o traço do meio), caixa de 140 de altura,
// traço de 24. Coordenadas recuadas 12 para o traço caber em 0..140.
const GH = 140;
const GSW = 24;
const G = {
  K: { w: 92, d: 'M12 0V140 M90 0L34 70L90 140' },
  A: { w: 104, d: 'M2 140L52 29L102 140' },
  R: { w: 96, d: 'M12 140V12H84V70H12 M48 70L90 140' },
  I: { w: 24, d: 'M12 0V140' },
  N: { w: 100, d: 'M12 140V12L88 128V0' },
  F: { w: 90, d: 'M12 140V12H90 M12 70H76' },
  Z: { w: 96, d: 'M4 12H90L6 128H92' },
  S: { w: 96, d: 'M92 12H12V70H84V128H4' },
  E: { w: 92, d: 'M92 12H12V128H92 M12 70H78' },
  O: { w: 100, d: 'M12 44Q12 12 44 12H56Q88 12 88 44V96Q88 128 56 128H44Q12 128 12 96Z' },
  D: { w: 100, d: 'M12 12H54Q88 12 88 46V94Q88 128 54 128H12Z' },
  C: { w: 96, d: 'M94 12H44Q12 12 12 44V96Q12 128 44 128H94' },
  ' ': { w: 60, d: '' },
};
module.exports = { G, GH, GSW };
```

- [ ] **Step 4: criar `scripts/marca/build-logos.js`**

```js
// Gera os SVGs da marca em assets/marca/. Uso: node scripts/marca/build-logos.js
const fs = require('fs');
const path = require('path');
const { MARCA_DIR } = require('./config');
const { K_PATH, K_BOX } = require('./k');
const { G, GH, GSW } = require('./glyphs');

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

// Texto em arco no selo (centro 500,500). spanDeg = abertura total do texto.
function arcText(str, { r, top, spanDeg, track, color }) {
  const gl = [...str].map((c) => {
    if (!G[c]) throw new Error(`Letra sem desenho no selo: "${c}"`);
    return G[c];
  });
  const rawW = gl.reduce((a, g) => a + g.w, 0) + track * (gl.length - 1);
  const scale = ((spanDeg * Math.PI) / 180) * r / rawW;
  let s = (-rawW * scale) / 2;
  const out = [];
  for (const g of gl) {
    const mid = s + (g.w * scale) / 2;
    s += (g.w + track) * scale;
    if (!g.d) continue;
    const a = mid / r;
    const x = 500 + r * Math.sin(a);
    const y = top ? 500 - r * Math.cos(a) : 500 + r * Math.cos(a);
    const rot = ((top ? a : -a) * 180) / Math.PI;
    out.push(`<path class="glyph" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f4(scale)}) translate(${-g.w / 2} ${-GH / 2})" d="${g.d}" fill="none" stroke="${color}" stroke-width="${GSW}" stroke-linejoin="miter" stroke-miterlimit="10"/>`);
  }
  return out.join('');
}

const SELOS = {
  'kf-selo-colorido': { borda: C.branco, cima: C.laranja, baixo: C.preto, centro: C.preto, anel: C.laranja, k: C.branco, textoCima: C.preto, textoBaixo: C.laranja },
  'kf-selo-preto': { borda: C.branco, cima: C.preto, baixo: C.preto, centro: C.preto, anel: C.branco, k: C.branco, textoCima: C.branco, textoBaixo: C.branco },
  'kf-selo-branco': { borda: C.preto, cima: C.branco, baixo: C.branco, centro: C.branco, anel: C.preto, k: C.preto, textoCima: C.preto, textoBaixo: C.preto },
};

function selo(p) {
  const kh = 500;
  return [
    `<circle cx="500" cy="500" r="498" fill="${p.borda}"/>`,
    `<path d="M14 500A486 486 0 0 1 986 500Z" fill="${p.cima}"/>`,
    `<path d="M14 500A486 486 0 0 0 986 500Z" fill="${p.baixo}"/>`,
    `<rect x="14" y="496" width="972" height="8" fill="${p.borda}"/>`,
    `<circle cx="500" cy="500" r="320" fill="${p.centro}" stroke="${p.borda}" stroke-width="8"/>`,
    `<circle cx="500" cy="500" r="290" fill="none" stroke="${p.anel}" stroke-width="16"/>`,
    kAt(500 - kWidth(kh) / 2, 500 - kh / 2, kh, p.k),
    arcText('KARINA FRANZIN', { r: 403, top: true, spanDeg: 140, track: 36, color: p.textoCima }),
    arcText('ASSESSORIA DE CORRIDA', { r: 403, top: false, spanDeg: 150, track: 30, color: p.textoBaixo }),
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

fs.mkdirSync(MARCA_DIR, { recursive: true });

for (const [n, c] of [['kf-k-laranja', C.laranja], ['kf-k-preto', C.preto], ['kf-k-branco', C.branco]]) {
  write(n, K_BOX.w, K_BOX.h, kAt(0, 0, K_BOX.h, c), 'Karina Franzin');
}
for (const [n, bg] of [['kf-k-branco-sobre-laranja', C.laranja], ['kf-k-branco-sobre-preto', C.preto]]) {
  const h = 560;
  write(n, 1000, 1000, `<rect width="1000" height="1000" fill="${bg}"/>${kAt(500 - kWidth(h) / 2, 500 - h / 2, h, C.branco)}`, 'Karina Franzin');
}
for (const [n, p] of Object.entries(SELOS)) write(n, 1000, 1000, selo(p), T);

const WP = path.join(__dirname, 'wordmark-paths.json');
if (fs.existsSync(WP)) {
  const wp = JSON.parse(fs.readFileSync(WP, 'utf8'));
  for (const [v, p] of Object.entries(WM)) {
    const hz = horizontal(wp, p);
    write(`kf-horizontal-${v}`, hz.w, hz.h, hz.body, T);
    const vt = vertical(wp, p);
    write(`kf-vertical-${v}`, vt.w, vt.h, vt.body, T);
  }
} else {
  console.warn('! wordmark-paths.json ausente: versões horizontal e vertical não geradas (Task 3)');
}
```

- [ ] **Step 5: gerar e rodar o teste**

Run: `node scripts/marca/build-logos.js && node scripts/marca/test-marca.js logos`
Esperado: 8 linhas `✓ ...svg`, um aviso sobre `wordmark-paths.json` e `✓ logos`.

- [ ] **Step 6: renderizar uma prévia e conferir visualmente**

Run (prévia no scratchpad, fora do repositório):
```bash
node -e "const s=require('sharp');s('assets/marca/kf-selo-colorido.svg',{density:150}).resize(800).png().toFile(process.argv[1]).then(()=>console.log('ok'))" "C:/Users/oigor/AppData/Local/Temp/claude/s/811581444734/scratchpad/selo-previa.png"
```
Abrir a imagem com a ferramenta Read e comparar com o selo original: letras dentro da faixa, sem encostar no círculo central nem na borda, texto de cima centralizado no topo, texto de baixo legível da esquerda para a direita, K centralizado. Se algo estiver fora, ajustar `r`, `spanDeg` ou `track` em `selo()` (ou o desenho da letra em `glyphs.js`) e repetir os Steps 5 e 6.

- [ ] **Step 7: CHECKPOINT. Mostrar ao usuário e esperar aprovação**

Enviar a prévia do selo e a do K (`kf-k-branco-sobre-preto.svg` renderizado da mesma forma) com `SendUserFile`. Perguntar se as letras do selo e o K estão aprovados. **Não seguir para a Task 3 sem um sim.** Ajustes pedidos voltam ao Step 4.

- [ ] **Step 8: commit**

```bash
git add scripts/marca/k.js scripts/marca/glyphs.js scripts/marca/build-logos.js assets/marca/kf-k-*.svg assets/marca/kf-selo-*.svg
git commit -m "feat(marca): K e selo em vetor com Assessoria de Corrida"
```

---

### Task 3: versões horizontal e vertical (Barlow Condensed em curvas)

**Files:**
- Create: `scripts/marca/fonts/BarlowCondensed-ExtraBoldItalic.ttf`, `scripts/marca/fonts/BarlowCondensed-SemiBold.ttf`, `scripts/marca/fonts/OFL.txt`
- Create: `scripts/marca/text-to-path.py`, `scripts/marca/wordmark-paths.json`
- Create (gerados): `assets/marca/kf-horizontal-{claro,escuro,laranja}.svg`, `assets/marca/kf-vertical-{claro,escuro,laranja}.svg`

**Interfaces:**
- Consumes: `horizontal()` e `vertical()` de `build-logos.js` (Task 2).
- Produces: `wordmark-paths.json` = `{ nome: {upm, cap, glyphs:[{ch, d, adv}]}, descritor: {...} }`. `d` em unidades da fonte, eixo y já invertido (linha de base em y=0, letras para cima em y negativo).

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js wordmarks`
Esperado: `✗ wordmarks` com "falta assets/marca/kf-horizontal-claro.svg".

- [ ] **Step 2: PEDIR PERMISSÃO para baixar as fontes**

Perguntar ao usuário antes de baixar. Origem: repositório oficial do Google Fonts no GitHub (licença OFL, gratuita):
- `https://github.com/google/fonts/raw/main/ofl/barlowcondensed/BarlowCondensed-ExtraBoldItalic.ttf` (cerca de 100 KB)
- `https://github.com/google/fonts/raw/main/ofl/barlowcondensed/BarlowCondensed-SemiBold.ttf` (cerca de 100 KB)
- `https://github.com/google/fonts/raw/main/ofl/barlowcondensed/OFL.txt` (licença)

**Não baixar sem um sim.**

- [ ] **Step 3: baixar (após o sim)**

```bash
mkdir -p scripts/marca/fonts
for f in BarlowCondensed-ExtraBoldItalic.ttf BarlowCondensed-SemiBold.ttf OFL.txt; do curl -fsSL -o "scripts/marca/fonts/$f" "https://github.com/google/fonts/raw/main/ofl/barlowcondensed/$f"; done
ls -la scripts/marca/fonts
```
Esperado: três arquivos. Os dois `.ttf` com mais de 50 KB.

- [ ] **Step 4: criar `scripts/marca/text-to-path.py`**

```python
"""Extrai os contornos da Barlow Condensed para wordmark-paths.json.

Uso: python -I scripts/marca/text-to-path.py scripts/marca/fonts scripts/marca/wordmark-paths.json
"""
import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont


def glyph_run(font_path, text):
    font = TTFont(font_path)
    glyph_set = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    glyphs = []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(glyph_set)
        glyph_set[name].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        glyphs.append({"ch": ch, "d": pen.getCommands(), "adv": hmtx[name][0]})
    return {"upm": font["head"].unitsPerEm, "cap": font["OS/2"].sCapHeight, "glyphs": glyphs}


def main(fonts_dir, out_path):
    data = {
        "nome": glyph_run(f"{fonts_dir}/BarlowCondensed-ExtraBoldItalic.ttf", "KARINA FRANZIN"),
        "descritor": glyph_run(f"{fonts_dir}/BarlowCondensed-SemiBold.ttf", "ASSESSORIA DE CORRIDA"),
    }
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=1)
    print(f"ok: {out_path}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
```

- [ ] **Step 5: gerar os contornos e os SVGs**

Run:
```bash
python -I scripts/marca/text-to-path.py scripts/marca/fonts scripts/marca/wordmark-paths.json
node scripts/marca/build-logos.js
node scripts/marca/test-marca.js logos wordmarks
```
Esperado: `ok: ...json`, 14 linhas `✓ ...svg`, `✓ logos` e `✓ wordmarks`.

- [ ] **Step 6: conferir visualmente**

Renderizar `kf-horizontal-escuro.svg` (sobre fundo `#141414`) e `kf-vertical-laranja.svg` no scratchpad com o mesmo comando `node -e` da Task 2 Step 6, acrescentando `.flatten({background:'#141414'})` ou `{background:'#ff6b35'}` antes de `.png()`. Abrir com Read. Conferir: descritor com a mesma largura do nome, fio laranja centralizado na altura do K, nada cortado na borda do viewBox (o itálico não pode estourar à direita). Se cortar, aumentar a folga final (`+ 6` em `horizontal`, `+ 20` em `vertical`) e gerar de novo.

- [ ] **Step 7: commit**

```bash
git add scripts/marca/fonts scripts/marca/text-to-path.py scripts/marca/wordmark-paths.json assets/marca/kf-horizontal-*.svg assets/marca/kf-vertical-*.svg
git commit -m "feat(marca): versões horizontal e vertical com Barlow Condensed em curvas"
```

---

### Task 4: PNGs, ícones, arquivos antigos e manifest

**Files:**
- Create: `scripts/marca/export-png.js`, `favicon.svg`
- Create (gerados): `assets/marca/png/*.png` (29)
- Modify (regerados): `favicon.png`, `apple-touch-icon.png`, `assets/img/KarinaFranzin80.webp`, `assets/img/logoKarinaFranzin.png`, `assets/img/logo.jpg`, `site.webmanifest`

**Interfaces:**
- Consumes: os 14 SVGs (Tasks 2–3), `ALL_SVGS` e `PNG_SIZES` de `config.js`.
- Produces: `assets/marca/png/<nome>-512.png`, `<nome>-1024.png`, `kf-selo-colorido-perfil-1080.png`, usados pela página `/marca/` (Task 6).

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js png`
Esperado: `✗ png` com "falta assets/marca/png/kf-k-laranja-512.png" e `favicon.png é 1080x1136, esperado 512x512`.

- [ ] **Step 2: criar `scripts/marca/export-png.js`**

```js
// Exporta PNGs, ícones e arquivos antigos a partir dos SVGs. Uso: node scripts/marca/export-png.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { ROOT, MARCA_DIR, ALL_SVGS, PNG_SIZES } = require('./config');

const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };

function render(name, width) {
  const buf = fs.readFileSync(path.join(MARCA_DIR, `${name}.svg`));
  const vw = +/viewBox="0 0 ([\d.]+) /.exec(buf.toString())[1];
  const density = Math.ceil(((72 * width) / vw) * 1.5);
  return sharp(buf, { density }).resize({ width });
}

// Selo colorido de `w` px centralizado numa tela w×h (mantém as dimensões dos arquivos antigos).
async function legado(rel, w, h, formato) {
  const fundo = formato === 'jpg' ? { r: 0, g: 0, b: 0, alpha: 1 } : TRANSPARENTE;
  const selo = await render('kf-selo-colorido', w).png().toBuffer();
  let img = sharp(selo).extend({ top: Math.floor((h - w) / 2), bottom: Math.ceil((h - w) / 2), left: 0, right: 0, background: fundo });
  if (formato === 'jpg') img = img.flatten({ background: '#000000' }).jpeg({ quality: 90 });
  else if (formato === 'webp') img = img.webp({ quality: 90 });
  else img = img.png();
  await img.toFile(path.join(ROOT, rel));
  console.log('✓', rel);
}

(async () => {
  const outDir = path.join(MARCA_DIR, 'png');
  fs.mkdirSync(outDir, { recursive: true });
  for (const n of ALL_SVGS) {
    for (const s of PNG_SIZES) await render(n, s).png().toFile(path.join(outDir, `${n}-${s}.png`));
  }
  await render('kf-selo-colorido', 1080).png().toFile(path.join(outDir, 'kf-selo-colorido-perfil-1080.png'));
  console.log(`✓ ${ALL_SVGS.length * PNG_SIZES.length + 1} PNGs em assets/marca/png`);

  await render('kf-k-branco-sobre-laranja', 512).png().toFile(path.join(ROOT, 'favicon.png'));
  await render('kf-k-branco-sobre-laranja', 180).png().toFile(path.join(ROOT, 'apple-touch-icon.png'));
  fs.copyFileSync(path.join(MARCA_DIR, 'kf-k-branco-sobre-laranja.svg'), path.join(ROOT, 'favicon.svg'));
  console.log('✓ favicon.png, apple-touch-icon.png, favicon.svg');

  await legado('assets/img/KarinaFranzin80.webp', 80, 84, 'webp');
  await legado('assets/img/logoKarinaFranzin.png', 350, 368, 'png');
  await legado('assets/img/logo.jpg', 1080, 1136, 'jpg');

  const mfPath = path.join(ROOT, 'site.webmanifest');
  const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
  mf.name = 'Karina Franzin - Assessoria de Corrida';
  fs.writeFileSync(mfPath, `${JSON.stringify(mf, null, 4)}\n`);
  console.log('✓ site.webmanifest');
})().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 3: gerar e testar**

Run: `node scripts/marca/export-png.js && node scripts/marca/test-marca.js png`
Esperado: linhas `✓` e `✓ png`.

- [ ] **Step 4: conferir visualmente**

Abrir com Read `favicon.png`, `assets/img/logo.jpg` e `assets/marca/png/kf-horizontal-escuro-1024.png`. Conferir: K centralizado no ícone, selo novo com "ASSESSORIA DE CORRIDA" no `logo.jpg` sobre fundo preto, bordas nítidas.

- [ ] **Step 5: commit**

```bash
git add scripts/marca/export-png.js assets/marca/png favicon.svg favicon.png apple-touch-icon.png assets/img/KarinaFranzin80.webp assets/img/logoKarinaFranzin.png assets/img/logo.jpg site.webmanifest
git commit -m "feat(marca): PNGs, ícones e selo novo nos arquivos de logo antigos"
```

---

### Task 5: aplicar no site (logo do topo, fontes, favicon, CSS)

**Files:**
- Create: `scripts/marca/apply-site.js`
- Modify: `components/navbar.html`, cerca de 55 `index.html` gerados, templates com link de fonte ou favicon, `css/styles.css`

**Interfaces:**
- Consumes: `assets/marca/kf-horizontal-escuro.svg` (viewBox para largura e altura), `listHtml()` e `SKIP_HTML` de `config.js`.
- Produces: classe CSS `.navbar-wordmark` e variáveis `--font-display`, `--kf-laranja`, `--kf-preto`, `--kf-branco`.

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js site`
Esperado: `✗ site` com "404.html: ainda usa o selo de 80px" e similares.

- [ ] **Step 2: criar `scripts/marca/apply-site.js`**

```js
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
```

- [ ] **Step 3: simular**

Run: `node scripts/marca/apply-site.js --dry`
Esperado: cerca de 60 a 80 arquivos listados (páginas + templates + `components/navbar.html`), nenhum de `percursos/index.html`, `percursos/corrida-de-rua-de-moncoes/`, `percursos/corrida-no-lago-assary-votuporanga/`, `admin/` ou `node_modules/`.

- [ ] **Step 4: aplicar**

Run: `node scripts/marca/apply-site.js`

- [ ] **Step 5: editar `css/styles.css`, bloco `:root` (perto da linha 261)**

Logo depois de `    --font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;` inserir:
```css
    --font-display: 'Barlow Condensed', 'Arial Narrow', sans-serif;
    --kf-laranja: #ff6b35;
    --kf-preto: #1a1a1a;
    --kf-branco: #ffffff;
```

- [ ] **Step 6: editar `css/styles.css`, logo do topo**

Logo depois do bloco `.navbar-logo { ... }` (perto da linha 58) inserir:
```css
.navbar-wordmark {
    display: block;
    height: 40px;
    width: auto;
}

@media (max-width: 480px) {
    .navbar-wordmark {
        height: 34px;
    }
}
```

- [ ] **Step 7: editar `css/styles.css`, títulos**

Logo depois do bloco `.section-title { ... }` (perto da linha 298) inserir:
```css
h1,
h2,
.hero-title,
.section-title {
    font-family: var(--font-display);
}

.hero-title,
.section-title {
    font-style: italic;
    letter-spacing: 0.3px;
}
```

- [ ] **Step 8: testar e rodar de novo para provar que não duplica**

Run: `node scripts/marca/test-marca.js site && node scripts/marca/apply-site.js --dry`
Esperado: `✓ site` e depois `[simulação] 0 arquivos alterados`.

- [ ] **Step 9: revisar o diff**

Run: `git diff --stat` e `git diff components/navbar.html index.html | head -60`
Esperado: só as trocas de logo, fonte e favicon e o CSS. Nenhum arquivo `percursos/` dos três excluídos com diff novo (`git diff --stat -- percursos/index.html` mostra só as alterações antigas do usuário).

- [ ] **Step 10: commit (sem os três arquivos do usuário)**

```bash
git add scripts/marca/apply-site.js css/styles.css
git add -u -- . ':!percursos/index.html' ':!percursos/corrida-de-rua-de-moncoes/index.html' ':!percursos/corrida-no-lago-assary-votuporanga/index.html'
git status --short | grep -E '^ M' || true
git commit -m "feat(site): logo horizontal no topo, Barlow Condensed nos títulos e favicon novo"
```
Esperado no `git status`: só os três arquivos de `percursos/` continuam como ` M` (não preparados).

---

### Task 6: página `/marca/` e link no admin

**Files:**
- Create: `marca/index.html`, `marca/assets/marca.css`, `marca/assets/marca.js`
- Modify: `admin/index.html:18-21` (bloco `.user-info`)

**Interfaces:**
- Consumes: `assets/marca/*.svg`, `assets/marca/png/<nome>-512.png`, `-1024.png`, `kf-selo-colorido-perfil-1080.png`. Geometria do K (`K_PARTS` de `k.js`, copiada inline).
- Produces: página pública em `/marca/` com `noindex`.

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js pagina`
Esperado: `✗ pagina` com "falta marca/index.html".

- [ ] **Step 2: criar `marca/index.html`**

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>Marca · Karina Franzin — Assessoria de Corrida</title>
    <meta name="description" content="Manual da marca Karina Franzin: logos, cores, tipografia, grafismo e downloads.">
    <meta name="theme-color" content="#1a1a1a">
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="icon" type="image/png" href="/favicon.png">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Barlow+Condensed:ital,wght@0,500;0,600;0,800;1,800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/marca/assets/marca.css">
</head>
<body>
    <svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <symbol id="k" viewBox="294 192 494 696"><path d="M294 192H428V353.3L294 502Z M294 888H428V726.7L294 578Z M613 192H788L475 540L788 888H613L300 540Z"/></symbol>
        <symbol id="faixas" viewBox="0 0 600 300"><path d="M100 300L370 0H450L180 300Z" fill="#ff6b35"/><path d="M220 300L490 0H520L250 300Z" fill="#ffffff"/><path d="M290 300L560 0H590L320 300Z" fill="#ff6b35"/></symbol>
    </svg>

    <!-- 00 Capa -->
    <header class="capa">
        <div class="wrap">
            <svg class="capa-k" viewBox="290 188 502 704" aria-hidden="true">
                <path class="p1" d="M294 192H428V353.3L294 502Z"/>
                <path class="p2" d="M294 888H428V726.7L294 578Z"/>
                <path class="p3" d="M613 192H788L475 540L788 888H613L300 540Z"/>
            </svg>
            <h1>O universo<br><span>Karina Franzin</span></h1>
            <p>Manual da marca · Assessoria de Corrida</p>
        </div>
        <svg class="capa-faixas" aria-hidden="true"><use href="#faixas"/></svg>
        <div class="loop" aria-hidden="true">
            <div class="loop-trilho">
                <span>Ciência</span><b>·</b><span>Consistência</span><b>·</b><span>Evolução</span><b>·</b><span>Prevenção</span><b>·</b><span>Conquista</span><b>·</b>
                <span>Ciência</span><b>·</b><span>Consistência</span><b>·</b><span>Evolução</span><b>·</b><span>Prevenção</span><b>·</b><span>Conquista</span><b>·</b>
            </div>
        </div>
    </header>

    <main>
        <!-- 01 A marca -->
        <section class="sec" id="marca">
            <div class="wrap">
                <span class="sec-num">01</span>
                <h2>A marca</h2>
                <p class="lead">Karina Franzin é treinadora de corrida, fisioterapeuta e profissional de Educação Física, e segue competindo como atleta de elite: campeã do pelotão geral da São Silvestre em 2023 e da Meia Maratona de Brasília Elite em 2022. A assessoria, online e presencial a partir de Votuporanga-SP, une a ciência do treinamento e a biomecânica para que cada corredor evolua com saúde, do primeiro quilômetro ao recorde pessoal.</p>
            </div>
        </section>

        <!-- 02 O K -->
        <section class="sec sec--cinza" id="k">
            <div class="wrap k-demo">
                <div>
                    <span class="sec-num">02</span>
                    <h2>O K</h2>
                    <p class="lead">Três peças: dois traços e a ponta. O corte no traço vertical dá a sensação de avanço, e a inclinação das pernas, cerca de 48°, vira o grafismo da marca.</p>
                    <ul class="k-fatos">
                        <li><strong>3 peças</strong>traço superior, traço inferior e ponta</li>
                        <li><strong>48°</strong>inclinação das pernas, usada nas faixas</li>
                        <li><strong>1 cor</strong>o K é sempre de uma cor só</li>
                    </ul>
                </div>
                <svg id="k-explode" class="k-explode" viewBox="240 150 620 780" role="button" tabindex="0" aria-label="K da marca. Toque para separar as peças.">
                    <path class="p1" d="M294 192H428V353.3L294 502Z"/>
                    <path class="p2" d="M294 888H428V726.7L294 578Z"/>
                    <path class="p3" d="M613 192H788L475 540L788 888H613L300 540Z"/>
                    <path class="k-angulo" d="M300 540H700 M300 540L613 192"/>
                </svg>
            </div>
        </section>

        <!-- 03 Versões -->
        <section class="sec" id="versoes">
            <div class="wrap">
                <span class="sec-num">03</span>
                <h2>Versões</h2>
                <p class="lead">O selo é o logo principal. No topo do site e em espaços horizontais, use a versão horizontal. O K sozinho serve para ícones e marca-d'água.</p>
                <div class="grade" id="grade-versoes"></div>
            </div>
        </section>

        <!-- 04 Regras de uso -->
        <section class="sec sec--cinza" id="regras">
            <div class="wrap">
                <span class="sec-num">04</span>
                <h2>Regras de uso</h2>
                <div class="regras">
                    <div class="protecao">
                        <div class="protecao-caixa"><img src="/assets/marca/kf-k-laranja.svg" alt="" width="140" height="197"></div>
                        <p class="legenda">Espaço livre em volta: a largura do traço vertical do K, em todos os lados.</p>
                    </div>
                    <table class="tabela">
                        <thead><tr><th>Versão</th><th>Digital</th><th>Impresso</th></tr></thead>
                        <tbody>
                            <tr><td>Selo</td><td>64px</td><td>2,5cm</td></tr>
                            <tr><td>Horizontal</td><td>140px de largura</td><td>3,5cm</td></tr>
                            <tr><td>K</td><td>16px</td><td>0,5cm</td></tr>
                        </tbody>
                    </table>
                </div>
                <h3 class="sub">Não faça</h3>
                <div class="proibidos">
                    <div class="proibido"><div class="proibido-prev x-esticar"><img src="/assets/marca/kf-k-laranja.svg" alt=""></div>Distorcer</div>
                    <div class="proibido"><div class="proibido-prev x-girar"><img src="/assets/marca/kf-k-laranja.svg" alt=""></div>Girar</div>
                    <div class="proibido"><div class="proibido-prev x-cor"><img src="/assets/marca/kf-k-laranja.svg" alt=""></div>Trocar a cor</div>
                    <div class="proibido"><div class="proibido-prev x-sombra"><img src="/assets/marca/kf-k-laranja.svg" alt=""></div>Sombra ou brilho</div>
                    <div class="proibido"><div class="proibido-prev x-setas"><img src="/assets/marca/kf-k-laranja.svg" alt=""><span>»</span></div>Acrescentar setas</div>
                    <div class="proibido"><div class="proibido-prev x-foto"><img src="/assets/marca/kf-selo-colorido.svg" alt=""></div>Selo sobre fundo confuso</div>
                </div>
            </div>
        </section>

        <!-- 05 Cores -->
        <section class="sec" id="cores">
            <div class="wrap">
                <span class="sec-num">05</span>
                <h2>Cores</h2>
                <p class="lead">Três cores principais, sempre chapadas, sem degradê. Os cinzas são só de apoio, no digital.</p>
                <div class="cores">
                    <div class="cor"><div class="cor-amostra" style="background:#ff6b35"></div><div class="cor-info"><strong>Laranja K</strong><span>#ff6b35 · RGB 255, 107, 53</span><div class="bt-grupo"><button class="bt" data-copiar="#ff6b35">Copiar HEX</button><button class="bt" data-copiar="rgb(255, 107, 53)">Copiar RGB</button></div></div></div>
                    <div class="cor"><div class="cor-amostra" style="background:#1a1a1a"></div><div class="cor-info"><strong>Preto Carbono</strong><span>#1a1a1a · RGB 26, 26, 26</span><div class="bt-grupo"><button class="bt" data-copiar="#1a1a1a">Copiar HEX</button><button class="bt" data-copiar="rgb(26, 26, 26)">Copiar RGB</button></div></div></div>
                    <div class="cor"><div class="cor-amostra" style="background:#ffffff;border-bottom:1px solid #e5e5e5"></div><div class="cor-info"><strong>Branco</strong><span>#ffffff · RGB 255, 255, 255</span><div class="bt-grupo"><button class="bt" data-copiar="#ffffff">Copiar HEX</button><button class="bt" data-copiar="rgb(255, 255, 255)">Copiar RGB</button></div></div></div>
                    <div class="cor cor--apoio"><div class="cor-amostra" style="background:#f5f5f5"></div><div class="cor-info"><strong>Cinza claro</strong><span>#f5f5f5 · apoio digital</span><div class="bt-grupo"><button class="bt" data-copiar="#f5f5f5">Copiar HEX</button></div></div></div>
                    <div class="cor cor--apoio"><div class="cor-amostra" style="background:#555555"></div><div class="cor-info"><strong>Cinza texto</strong><span>#555555 · apoio digital</span><div class="bt-grupo"><button class="bt" data-copiar="#555555">Copiar HEX</button></div></div></div>
                </div>
            </div>
        </section>

        <!-- 06 Tipografia -->
        <section class="sec sec--cinza" id="tipografia">
            <div class="wrap">
                <span class="sec-num">06</span>
                <h2>Tipografia</h2>
                <div class="tipos">
                    <div class="tipo">
                        <div class="tipo-aa tipo-barlow">Aa</div>
                        <p class="tipo-meta">Barlow Condensed · títulos, etiquetas e números</p>
                        <div class="tipo-pesos">
                            <p class="tipo-barlow" style="font-size:36px;text-transform:uppercase">Bora pro 10K</p>
                            <p style="font:600 15px var(--disp);letter-spacing:3px;text-transform:uppercase;color:var(--lar)">Assessoria de Corrida</p>
                            <p style="font:500 32px var(--disp)">4:35/km · 21,1 km · 1:38:20</p>
                        </div>
                    </div>
                    <div class="tipo">
                        <div class="tipo-aa tipo-inter">Aa</div>
                        <p class="tipo-meta">Inter · textos corridos</p>
                        <div class="tipo-pesos">
                            <p>Treino inteligente, com ciência e prevenção de lesões. Um passo de cada vez, do primeiro quilômetro ao recorde pessoal.</p>
                            <p style="font-weight:600">Subtítulos em Inter SemiBold.</p>
                        </div>
                    </div>
                </div>
                <div class="teste">
                    <label for="teste-fonte" class="tipo-meta">Teste a fonte</label>
                    <input id="teste-fonte" type="text" maxlength="40" placeholder="Digite seu nome ou seu pace">
                    <div id="teste-saida" class="teste-saida">Bora pro 10K</div>
                </div>
            </div>
        </section>

        <!-- 07 Grafismo -->
        <section class="sec" id="grafismo">
            <div class="wrap">
                <span class="sec-num">07</span>
                <h2>Grafismo</h2>
                <p class="lead">Tudo sai do próprio K: faixas na inclinação das pernas e o K gigante, cortado pela borda, em tom sobre tom.</p>
                <div class="pecas">
                    <figure>
                        <div class="peca peca-4x5" style="background:#1a1a1a">
                            <svg class="peca-faixas" aria-hidden="true"><use href="#faixas"/></svg>
                            <div class="peca-txt"><div class="etq" style="color:#ff6b35">Faixas diagonais</div><div class="tit">Cantos, divisores e mangas</div></div>
                        </div>
                    </figure>
                    <figure>
                        <div class="peca peca-4x5" style="background:#ff6b35">
                            <svg class="peca-k" style="left:-18%;bottom:-22%;width:90%;color:#f25a22" aria-hidden="true" viewBox="294 192 494 696"><use href="#k"/></svg>
                            <div class="peca-txt"><div class="etq" style="color:#1a1a1a">K gigante</div><div class="tit">Fundo de capas e banners</div></div>
                        </div>
                    </figure>
                    <figure>
                        <div class="peca peca-4x5" style="background:#1a1a1a">
                            <svg class="peca-k" style="right:-30%;top:-6%;width:95%;color:#262626" aria-hidden="true" viewBox="294 192 494 696"><use href="#k"/></svg>
                            <div class="peca-txt"><div class="etq" style="color:#ff6b35">Tom sobre tom</div><div class="tit">Cinza sobre preto, laranja sobre laranja</div></div>
                        </div>
                    </figure>
                </div>
            </div>
        </section>

        <!-- 08 Aplicações -->
        <section class="sec sec--cinza" id="aplicacoes">
            <div class="wrap">
                <span class="sec-num">08</span>
                <h2>Aplicações</h2>
                <p class="lead">Prévias de como a marca aparece em cada lugar. As versões finais das peças vêm nas próximas etapas.</p>
                <div class="mock mock-largo"><span class="rotulo">Prévia</span><div class="navbar-prev"><img src="/assets/marca/kf-horizontal-escuro.svg" alt="Topo do site com o logo horizontal"></div><p class="legenda">Topo do site</p></div>
                <div class="pecas">
                    <figure>
                        <div class="peca peca-4x5" style="background:#1a1a1a">
                            <span class="rotulo">Prévia</span>
                            <svg class="peca-faixas" aria-hidden="true"><use href="#faixas"/></svg>
                            <div class="peca-txt"><div class="etq" style="color:#ff6b35">Dica da Karina</div><div class="tit">3 erros de quem começa a correr</div></div>
                        </div>
                        <figcaption class="legenda">Post do Instagram</figcaption>
                    </figure>
                    <figure>
                        <div class="peca peca-9x16" style="background:#ff6b35">
                            <span class="rotulo">Prévia</span>
                            <svg class="peca-k" style="left:-30%;top:12%;width:110%;color:#f25a22" aria-hidden="true" viewBox="294 192 494 696"><use href="#k"/></svg>
                            <div class="peca-txt"><div class="etq" style="color:#1a1a1a">Treinão</div><div class="tit">Sábado, 6h no lago</div></div>
                            <img class="peca-logo" src="/assets/marca/kf-vertical-laranja.svg" alt="">
                        </div>
                        <figcaption class="legenda">Story</figcaption>
                    </figure>
                    <figure>
                        <div class="mock"><span class="rotulo">Prévia</span>
                            <svg viewBox="0 0 300 300" class="mock-svg" aria-label="Camiseta preta com o K laranja no peito">
                                <path d="M100 30L60 45L20 95L55 120L75 100V270H225V100L245 120L280 95L240 45L200 30Q150 60 100 30Z" fill="#1a1a1a"/>
                                <path d="M246 56L262 76M254 50L270 70" stroke="#ff6b35" stroke-width="6"/>
                                <image href="/assets/marca/kf-k-laranja.svg" x="168" y="82" width="30" height="42"/>
                            </svg>
                        </div>
                        <figcaption class="legenda">Camiseta</figcaption>
                    </figure>
                    <figure>
                        <div class="mock"><span class="rotulo">Prévia</span>
                            <svg viewBox="0 0 400 300" class="mock-svg" aria-label="Tenda laranja com o logo">
                                <rect x="80" y="160" width="240" height="110" fill="#1a1a1a"/>
                                <image href="/assets/marca/kf-selo-colorido.svg" x="165" y="170" width="70" height="70"/>
                                <path d="M60 120L200 40L340 120Z" fill="#ff6b35"/>
                                <image href="/assets/marca/kf-k-branco.svg" x="188" y="66" width="24" height="34"/>
                                <rect x="60" y="120" width="280" height="40" fill="#ff6b35"/>
                                <image href="/assets/marca/kf-horizontal-laranja.svg" x="110" y="125" width="180" height="30"/>
                                <rect x="62" y="160" width="6" height="120" fill="#1a1a1a"/>
                                <rect x="332" y="160" width="6" height="120" fill="#1a1a1a"/>
                            </svg>
                        </div>
                        <figcaption class="legenda">Tenda</figcaption>
                    </figure>
                    <figure>
                        <div class="mock"><span class="rotulo">Prévia</span>
                            <svg viewBox="0 0 200 400" class="mock-svg" aria-label="Wind banner laranja com o logo vertical">
                                <path d="M56 30V380" stroke="#1a1a1a" stroke-width="6"/>
                                <ellipse cx="56" cy="384" rx="34" ry="10" fill="#1a1a1a"/>
                                <path d="M59 40Q150 30 150 120V330Q110 320 59 330Z" fill="#ff6b35"/>
                                <image href="/assets/marca/kf-vertical-laranja.svg" x="68" y="90" width="74" height="200"/>
                            </svg>
                        </div>
                        <figcaption class="legenda">Wind banner</figcaption>
                    </figure>
                    <figure class="peca-largo">
                        <div class="peca peca-16x9" style="background:#1a1a1a">
                            <span class="rotulo">Prévia</span>
                            <svg class="peca-k" style="right:-6%;top:-30%;width:40%;color:#262626" aria-hidden="true" viewBox="294 192 494 696"><use href="#k"/></svg>
                            <img class="peca-logo-h" src="/assets/marca/kf-horizontal-escuro.svg" alt="">
                        </div>
                        <figcaption class="legenda">Banner do YouTube</figcaption>
                    </figure>
                </div>
            </div>
        </section>

        <!-- 09 Downloads -->
        <section class="sec sec--escura" id="downloads">
            <div class="wrap">
                <span class="sec-num">09</span>
                <h2>Downloads</h2>
                <p class="lead">SVG para gráfica e design (amplia sem perder qualidade). PNG para uso rápido em redes e documentos.</p>
                <ul class="downloads" id="lista-downloads"></ul>
            </div>
        </section>
    </main>

    <footer class="rodape"><div class="wrap">Karina Franzin · Assessoria de Corrida · karinafranzin.com.br</div></footer>
    <div class="aviso" id="aviso" role="status" aria-live="polite"></div>
    <script src="/marca/assets/marca.js"></script>
</body>
</html>
```

- [ ] **Step 3: criar `marca/assets/marca.css`**

```css
:root { --lar: #ff6b35; --pre: #1a1a1a; --bra: #ffffff; --cin: #f5f5f5; --txt: #555555; --disp: 'Barlow Condensed', 'Arial Narrow', sans-serif; --body: 'Inter', system-ui, sans-serif; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body { font-family: var(--body); color: var(--pre); background: var(--bra); line-height: 1.6; -webkit-font-smoothing: antialiased; }
img, svg { display: block; max-width: 100%; }
figure { margin: 0; }
.wrap { width: min(1120px, 100% - 40px); margin-inline: auto; }

.sec { padding: clamp(64px, 10vw, 120px) 0; }
.sec--cinza { background: var(--cin); }
.sec--escura { background: var(--pre); color: var(--bra); }
.sec-num { font: 600 14px var(--disp); letter-spacing: 3px; color: var(--lar); }
.sec h2 { font: italic 800 clamp(44px, 8vw, 80px)/0.95 var(--disp); text-transform: uppercase; margin: 8px 0 24px; }
.sub { font: italic 800 28px var(--disp); text-transform: uppercase; margin: 8px 0 16px; }
.lead { font-size: clamp(16px, 2vw, 19px); color: var(--txt); max-width: 680px; margin-bottom: 40px; }
.sec--escura .lead { color: #bbbbbb; }
.legenda { font-size: 13px; color: var(--txt); margin-top: 10px; }

/* 00 Capa */
.capa { position: relative; min-height: 100svh; display: flex; flex-direction: column; justify-content: center; overflow: hidden; background: var(--pre); color: var(--bra); padding: 80px 0 120px; }
.capa-k { width: clamp(110px, 20vw, 200px); margin-bottom: 32px; overflow: visible; }
.capa-k path { fill: var(--bra); opacity: 0; animation: entra 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
.capa-k .p1 { transform: translateY(-60px); animation-delay: 0.1s; }
.capa-k .p2 { transform: translateY(60px); animation-delay: 0.25s; }
.capa-k .p3 { transform: translateX(90px); animation-delay: 0.4s; }
.capa h1 { font: italic 800 clamp(52px, 11vw, 128px)/0.9 var(--disp); text-transform: uppercase; }
.capa h1 span { color: var(--lar); }
.capa p { margin-top: 18px; font: 600 15px var(--disp); letter-spacing: 3px; text-transform: uppercase; color: #bbbbbb; }
.capa-faixas { position: absolute; right: -60px; bottom: 60px; width: min(60vw, 600px); height: auto; aspect-ratio: 2 / 1; opacity: 0; transform: translateX(80px); animation: entra 1s 0.6s forwards; }
@keyframes entra { to { opacity: 1; transform: none; } }
.loop { position: absolute; left: 0; right: 0; bottom: 0; overflow: hidden; white-space: nowrap; border-top: 1px solid #333333; padding: 14px 0; }
.loop-trilho { display: inline-block; animation: loop 30s linear infinite; font: italic 800 22px var(--disp); text-transform: uppercase; color: #777777; }
.loop-trilho span { margin: 0 18px; }
.loop-trilho b { color: var(--lar); }
@keyframes loop { to { transform: translateX(-50%); } }

/* 02 O K */
.k-demo { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; align-items: center; }
.k-demo .lead { margin-bottom: 24px; }
.k-explode { width: min(100%, 380px); justify-self: center; cursor: pointer; overflow: visible; outline-offset: 8px; }
.k-explode .p1, .k-explode .p2, .k-explode .p3 { fill: var(--pre); transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1); }
.k-explode:hover .p1, .k-explode.aberto .p1 { transform: translate(-40px, -50px); }
.k-explode:hover .p2, .k-explode.aberto .p2 { transform: translate(-40px, 50px); }
.k-explode:hover .p3, .k-explode.aberto .p3 { transform: translateX(60px); }
.k-angulo { fill: none; stroke: var(--lar); stroke-width: 5; stroke-dasharray: 14 10; }
.k-fatos { list-style: none; display: grid; gap: 14px; }
.k-fatos li { border-left: 4px solid var(--lar); padding-left: 16px; color: var(--txt); }
.k-fatos strong { display: block; font: italic 800 28px/1.1 var(--disp); color: var(--pre); text-transform: uppercase; }

/* 03 Versões */
.grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 16px; }
.card { background: var(--bra); border: 1px solid #e5e5e5; border-radius: 16px; overflow: hidden; }
.card-prev { aspect-ratio: 4 / 3; display: grid; place-items: center; padding: 28px; }
.card-prev img { max-height: 100%; width: auto; max-width: 100%; object-fit: contain; }
.bg-claro { background: var(--bra); border-bottom: 1px solid #eeeeee; }
.bg-escuro { background: var(--pre); }
.bg-laranja { background: var(--lar); }
.card-info { padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.card-info h3 { font-size: 14px; font-weight: 600; }
.card-info small { display: block; font-size: 12px; font-weight: 400; color: var(--txt); }
.bt-grupo { display: flex; flex-wrap: wrap; gap: 6px; }
.bt { font: 600 12px var(--body); color: var(--pre); background: none; border: 1px solid var(--pre); border-radius: 999px; padding: 6px 12px; text-decoration: none; cursor: pointer; white-space: nowrap; }
.bt:hover, .bt:focus-visible { background: var(--pre); color: var(--bra); }
.sec--escura .bt { color: var(--bra); border-color: #666666; }
.sec--escura .bt:hover, .sec--escura .bt:focus-visible { background: var(--lar); border-color: var(--lar); color: var(--pre); }

/* 04 Regras */
.regras { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; margin-bottom: 48px; align-items: start; }
.protecao { background: var(--bra); border-radius: 16px; padding: 32px; display: grid; justify-items: center; }
.protecao-caixa { padding: 38px; outline: 2px dashed var(--lar); }
.protecao-caixa img { width: 140px; height: auto; }
.tabela { width: 100%; border-collapse: collapse; background: var(--bra); border-radius: 16px; overflow: hidden; }
.tabela th, .tabela td { text-align: left; padding: 14px 16px; border-bottom: 1px solid #eeeeee; font-size: 15px; }
.tabela th { font: 600 13px var(--disp); letter-spacing: 2px; text-transform: uppercase; color: var(--txt); }
.proibidos { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.proibido { background: var(--bra); border-radius: 12px; padding: 16px; text-align: center; font-size: 13px; color: var(--txt); }
.proibido-prev { position: relative; height: 110px; display: flex; align-items: center; justify-content: center; gap: 4px; margin-bottom: 10px; overflow: hidden; border-radius: 8px; }
.proibido-prev::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to top right, transparent calc(50% - 2px), #e5484d calc(50% - 2px), #e5484d calc(50% + 2px), transparent calc(50% + 2px)); }
.proibido-prev img { height: 78px; width: auto; }
.x-esticar img { transform: scaleX(1.7); }
.x-girar img { transform: rotate(-20deg); }
.x-cor img { filter: hue-rotate(190deg); }
.x-sombra img { filter: drop-shadow(6px 6px 4px rgba(0, 0, 0, 0.6)); }
.x-setas img { height: 64px; }
.x-setas span { font: italic 800 64px/1 var(--disp); color: var(--lar); }
.x-foto { background: repeating-linear-gradient(45deg, #7a8b5a 0 14px, #c9a36b 14px 28px, #4d6b8a 28px 42px); }

/* 05 Cores */
.cores { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; }
.cor { border: 1px solid #e5e5e5; border-radius: 16px; overflow: hidden; background: var(--bra); }
.cor-amostra { height: 140px; }
.cor--apoio .cor-amostra { height: 70px; }
.cor-info { padding: 14px 16px; display: grid; gap: 8px; }
.cor-info strong { font: italic 800 22px/1 var(--disp); text-transform: uppercase; }
.cor-info span { font-size: 13px; color: var(--txt); font-variant-numeric: tabular-nums; }
.aviso { position: fixed; left: 50%; bottom: 24px; z-index: 10; transform: translate(-50%, 90px); background: var(--pre); color: var(--bra); padding: 10px 18px; border-radius: 999px; font-size: 14px; transition: transform 0.3s; }
.aviso.ver { transform: translate(-50%, 0); }

/* 06 Tipografia */
.tipos { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 24px; }
.tipo { background: var(--bra); border: 1px solid #e5e5e5; border-radius: 16px; padding: 28px; }
.tipo-aa { font-size: 96px; line-height: 1; margin-bottom: 10px; }
.tipo-barlow { font-family: var(--disp); font-weight: 800; font-style: italic; }
.tipo-inter { font-family: var(--body); font-weight: 600; }
.tipo-pesos p { margin-top: 12px; }
.tipo-meta { font-size: 13px; color: var(--txt); }
.teste { margin-top: 32px; }
.teste input { width: 100%; margin-top: 6px; font: 16px var(--body); padding: 12px 14px; border: 1px solid #cccccc; border-radius: 10px; background: var(--bra); }
.teste input:focus { outline: 2px solid var(--lar); border-color: transparent; }
.teste-saida { margin-top: 16px; font: italic 800 clamp(40px, 8vw, 88px)/1 var(--disp); text-transform: uppercase; overflow-wrap: anywhere; }

/* 07 e 08 Peças */
.pecas { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; align-items: start; }
.peca { position: relative; overflow: hidden; border-radius: 16px; color: var(--bra); }
.peca-4x5 { aspect-ratio: 4 / 5; }
.peca-9x16 { aspect-ratio: 9 / 16; }
.peca-16x9 { aspect-ratio: 16 / 9; }
.peca-largo { grid-column: 1 / -1; }
.peca-k { position: absolute; height: auto; aspect-ratio: 494 / 696; fill: currentColor; }
.peca-faixas { position: absolute; left: -10%; bottom: -4%; width: 90%; height: auto; aspect-ratio: 2 / 1; }
.peca-txt { position: absolute; left: 7%; top: 8%; right: 7%; }
.peca-logo { position: absolute; left: 50%; bottom: 7%; width: 42%; transform: translateX(-50%); }
.peca-logo-h { position: absolute; left: 6%; top: 50%; width: 48%; transform: translateY(-50%); }
.etq { font: 600 13px var(--disp); letter-spacing: 2.5px; text-transform: uppercase; }
.tit { font: italic 800 clamp(28px, 3.4vw, 40px)/0.95 var(--disp); text-transform: uppercase; margin-top: 6px; }
.rotulo { position: absolute; top: 12px; right: 12px; z-index: 2; background: rgba(0, 0, 0, 0.55); color: var(--bra); font-size: 11px; padding: 3px 10px; border-radius: 999px; }
.mock { position: relative; background: var(--bra); border: 1px solid #e5e5e5; border-radius: 16px; padding: 24px; display: grid; place-items: center; }
.mock-svg { width: 100%; max-height: 300px; }
.mock-largo { margin-bottom: 16px; justify-items: stretch; }
.navbar-prev { background: #141414; border-radius: 12px; height: 64px; display: flex; align-items: center; padding: 0 20px; }
.navbar-prev img { height: 40px; width: auto; }

/* 09 Downloads */
.downloads { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 8px; }
.downloads li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid #333333; border-radius: 12px; font-size: 14px; }
.rodape { padding: 40px 0; background: var(--pre); color: #888888; font-size: 13px; border-top: 1px solid #333333; }

@media (max-width: 760px) {
    .k-demo { grid-template-columns: 1fr; }
    .k-explode { width: min(70%, 300px); }
    .downloads { grid-template-columns: 1fr; }
    .downloads li { flex-direction: column; align-items: flex-start; }
}

@media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
    .capa-k path, .capa-faixas { opacity: 1; transform: none; }
}
```

- [ ] **Step 4: criar `marca/assets/marca.js`**

```js
// Página da marca: versões, downloads, copiar cor, K interativo e teste de fonte.
(function () {
  const ARQUIVOS = [
    { id: 'kf-selo-colorido', nome: 'Selo colorido', uso: 'Perfil, camiseta, adesivo', bg: 'claro' },
    { id: 'kf-selo-preto', nome: 'Selo preto', uso: 'Uma cor, fundo claro', bg: 'claro' },
    { id: 'kf-selo-branco', nome: 'Selo branco', uso: 'Uma cor, fundo escuro', bg: 'escuro' },
    { id: 'kf-horizontal-claro', nome: 'Horizontal claro', uso: 'Fundo claro', bg: 'claro' },
    { id: 'kf-horizontal-escuro', nome: 'Horizontal escuro', uso: 'Fundo escuro · topo do site', bg: 'escuro' },
    { id: 'kf-horizontal-laranja', nome: 'Horizontal laranja', uso: 'Fundo laranja · faixa da tenda', bg: 'laranja' },
    { id: 'kf-vertical-claro', nome: 'Vertical claro', uso: 'Fundo claro', bg: 'claro' },
    { id: 'kf-vertical-escuro', nome: 'Vertical escuro', uso: 'Fundo escuro', bg: 'escuro' },
    { id: 'kf-vertical-laranja', nome: 'Vertical laranja', uso: 'Wind banner, story', bg: 'laranja' },
    { id: 'kf-k-laranja', nome: 'K laranja', uso: 'Fundo claro ou escuro', bg: 'escuro' },
    { id: 'kf-k-preto', nome: 'K preto', uso: 'Fundo claro ou laranja', bg: 'laranja' },
    { id: 'kf-k-branco', nome: 'K branco', uso: 'Fundo escuro ou laranja', bg: 'laranja' },
    { id: 'kf-k-branco-sobre-laranja', nome: 'Ícone laranja', uso: 'Ícone do site e de app', bg: 'claro' },
    { id: 'kf-k-branco-sobre-preto', nome: 'Ícone preto', uso: 'Avatar alternativo', bg: 'claro' },
  ];
  const BASE = '/assets/marca/';

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  const grade = document.getElementById('grade-versoes');
  ARQUIVOS.forEach((a) => grade.appendChild(el(
    `<article class="card"><div class="card-prev bg-${a.bg}"><img src="${BASE}${a.id}.svg" alt="${a.nome}" loading="lazy"></div>`
    + `<div class="card-info"><h3>${a.nome}<small>${a.uso}</small></h3><div class="bt-grupo">`
    + `<a class="bt" href="${BASE}${a.id}.svg" download>SVG</a><a class="bt" href="${BASE}png/${a.id}-1024.png" download>PNG</a></div></div></article>`,
  )));

  const lista = document.getElementById('lista-downloads');
  ARQUIVOS.forEach((a) => lista.appendChild(el(
    `<li><span>${a.nome}</span><span class="bt-grupo"><a class="bt" href="${BASE}${a.id}.svg" download>SVG</a>`
    + `<a class="bt" href="${BASE}png/${a.id}-512.png" download>PNG 512</a><a class="bt" href="${BASE}png/${a.id}-1024.png" download>PNG 1024</a></span></li>`,
  )));
  lista.appendChild(el(`<li><span>Selo para foto de perfil</span><span class="bt-grupo"><a class="bt" href="${BASE}png/kf-selo-colorido-perfil-1080.png" download>PNG 1080</a></span></li>`));

  const aviso = document.getElementById('aviso');
  let avisoTimer;
  function avisar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('ver');
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => aviso.classList.remove('ver'), 1800);
  }
  document.querySelectorAll('[data-copiar]').forEach((b) => b.addEventListener('click', async () => {
    const valor = b.dataset.copiar;
    try {
      await navigator.clipboard.writeText(valor);
      avisar(`${valor} copiado`);
    } catch (e) {
      avisar(`Copie manualmente: ${valor}`);
    }
  }));

  const k = document.getElementById('k-explode');
  const alternar = () => k.classList.toggle('aberto');
  k.addEventListener('click', alternar);
  k.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); }
  });

  const entrada = document.getElementById('teste-fonte');
  const saida = document.getElementById('teste-saida');
  entrada.addEventListener('input', () => { saida.textContent = entrada.value.trim() || 'Bora pro 10K'; });
}());
```

- [ ] **Step 5: link no admin**

Em `admin/index.html`, dentro de `<div class="user-info">`, antes de `<span id="userEmail">`, inserir:
```html
                <a href="/marca/" class="btn-logout" target="_blank" rel="noopener">Manual da marca</a>
```

- [ ] **Step 6: testar**

Run: `node scripts/marca/test-marca.js pagina`
Esperado: `✓ pagina`.

- [ ] **Step 7: commit**

```bash
git add marca admin/index.html
git commit -m "feat(marca): página /marca/ com versões, regras, cores, tipografia e downloads"
```

---

### Task 7: atualizar `MANUAL_DE_MARCA.md`

**Files:**
- Modify: `MANUAL_DE_MARCA.md` (seção 2 e bloco do prompt na seção 4)

- [ ] **Step 1: confirmar que o teste falha**

Run: `node scripts/marca/test-marca.js manual`
Esperado: `✗ manual` com "manual ainda cita #f7931e" e "manual sem "/marca/"".

- [ ] **Step 2: substituir a seção "## 🎨 2. Diretrizes Visuais (Design System)" inteira (até antes de "## 🗣️ 3.") por:**

```markdown
## 🎨 2. Diretrizes Visuais (Design System)

> [!IMPORTANT]
> Manual visual completo, com downloads: **https://karinafranzin.com.br/marca/** (página fora do Google, abre para quem tem o link).
> Descritor oficial: **Assessoria de Corrida**. Não usar "Treinadora de Corrida" nem "Assessoria Esportiva" nos logos.

### A. Logos (arquivos em `assets/marca/`)
* **Selo (principal)**: `kf-selo-colorido.svg`, `kf-selo-preto.svg`, `kf-selo-branco.svg`. Uso: perfil das redes, camiseta, adesivo.
* **Horizontal**: `kf-horizontal-claro.svg`, `kf-horizontal-escuro.svg` (topo do site), `kf-horizontal-laranja.svg`.
* **Vertical**: `kf-vertical-claro.svg`, `kf-vertical-escuro.svg`, `kf-vertical-laranja.svg`. Uso: wind banner, story, capa.
* **K solto**: `kf-k-laranja.svg`, `kf-k-preto.svg`, `kf-k-branco.svg`. Ícones: `kf-k-branco-sobre-laranja.svg`, `kf-k-branco-sobre-preto.svg`.
* PNGs prontos em `assets/marca/png/` (512 e 1024px, mais `kf-selo-colorido-perfil-1080.png`).

### B. Paleta de Cores Oficial
> [!IMPORTANT]
> Três cores principais, sempre chapadas, **sem degradê**. **Nunca utilize tons azuis ou roxos.**

* **Laranja K (cor da marca)**: HEX `#ff6b35` · RGB `rgb(255, 107, 53)`. Destaques, CTAs, superfícies de impacto (tenda, wind banner).
* **Preto Carbono**: HEX `#1a1a1a` · RGB `rgb(26, 26, 26)`. Fundos escuros e textos.
* **Branco**: HEX `#ffffff`. Fundos claros e o K sobre cor.
* **Apoio digital**: Cinza claro `#f5f5f5` (fundos de seção) e Cinza texto `#555555` (parágrafos).

### C. Tipografia
* **Barlow Condensed** (Google Fonts): ExtraBold Itálico (800) em maiúsculas para títulos de impacto; SemiBold (600) em maiúsculas espaçadas para etiquetas e descritores; Medium (500) para números (pace, tempo, distância).
* **Inter**: textos corridos.

### D. Grafismo
* **Faixas diagonais** na inclinação das pernas do K (cerca de 48°), em laranja, branco ou preto: cantos de posts, divisores, mangas, faixa da tenda, vinhetas.
* **K gigante** cortado pela borda, em tom sobre tom (`#f25a22` sobre laranja, `#262626` sobre preto): fundo de capas e banners.
* **Não usar setas (»)** na marca.

### E. Regras de uso
* **Espaço livre** em volta do logo: a largura do traço vertical do K.
* **Tamanho mínimo**: selo 64px / 2,5cm · horizontal 140px de largura / 3,5cm · K 16px / 0,5cm.
* **Proibido**: distorcer, girar, trocar as cores, aplicar sombra ou brilho, acrescentar setas, colocar o selo sobre foto movimentada sem fundo, usar a versão antiga "Treinadora de Corrida", ampliar arquivo de baixa resolução.

### F. Estilo de Imagens e Fotos
* **Imagens de Pessoas**: Devem retratar corredores reais, com suor, esforço e sorrisos de conquista legítimos. Evitar fotos posadas demais em estúdios de vidro ou com modelos artificiais.
* **Ambientes**: Treinos na rua, parques, estradas de terra ou pistas de atletismo. Valorizar a luz natural (amanhecer ou entardecer).

---
```

- [ ] **Step 3: no bloco do prompt (seção 4), substituir os itens 3 e 4 por:**

```markdown
3. CORES OFICIAIS (Use em descrições visuais de artes):
   - Laranja K (HEX #ff6b35 - cor da marca, destaques e CTAs)
   - Preto Carbono (HEX #1a1a1a - fundos escuros e textos)
   - Branco (HEX #ffffff)
   * Cores chapadas, sem degradê. NUNCA use azul ou roxo em propostas criativas para esta marca.
4. TIPOGRAFIA: Barlow Condensed (títulos em ExtraBold Itálico e maiúsculas; números de pace e tempo em Medium) e Inter (corpo de texto). Grafismo: faixas diagonais no ângulo do K e K gigante tom sobre tom. Descritor da marca: "Assessoria de Corrida".
```

- [ ] **Step 4: testar**

Run: `node scripts/marca/test-marca.js manual`
Esperado: `✓ manual`.

- [ ] **Step 5: commit**

```bash
git add MANUAL_DE_MARCA.md
git commit -m "docs(marca): manual de marca com logos, paleta sem degradê, Barlow Condensed e regras"
```

---

### Task 8: verificação local completa (sem publicar)

**Files:** nenhum, a não ser correções que a verificação revelar (cada correção com seu commit).

- [ ] **Step 1: todas as verificações**

Run: `node scripts/marca/test-marca.js`
Esperado: `✓` nos seis grupos.

- [ ] **Step 2: subir o servidor local**

`preview_start` com `{ name: "site-karina" }` (porta 8090).

- [ ] **Step 3: computador (1280px)**

Para cada página (`/`, `/blog/como-comecar-a-correr-do-zero/`, `/eventos/treinao-lord-lion/`, `/plano-performance/`, `/percursos/corrida-passo-a-passo-novo-horizonte/`, `/marca/`):
- `navigate` para `http://localhost:8090<página>`.
- `read_console_messages` com `onlyErrors: true`: nenhum erro novo (404 de `kf-*` ou `favicon.svg` é falha).
- `javascript_tool`: `[getComputedStyle(document.querySelector('h1,h2')).fontFamily, document.querySelector('.navbar-wordmark')?.getBoundingClientRect().height]`. Esperado: começa com `"Barlow Condensed"`, altura 40 (exceto `/marca/`, que não tem navbar).
- `computer` → `screenshot` do topo.

- [ ] **Step 4: celular (375px)**

`resize_window` com `preset: "mobile"`, recarregar `/` e `/marca/`, conferir com screenshot: logo do topo com 34px de altura sem empurrar o botão do menu, seções do `/marca/` em uma coluna, sem rolagem lateral (`document.documentElement.scrollWidth <= 375`). Depois `resize_window` com `preset: "desktop"`.

- [ ] **Step 5: interações do `/marca/`**

- Clicar em "Copiar HEX" do Laranja K → aviso "#ff6b35 copiado" aparece.
- Clicar no K da seção 02 → classe `aberto` alternada.
- Digitar "4:35/km" no teste de fonte → `#teste-saida` mostra "4:35/km".
- `read_network_requests` com `urlPattern: "/assets/marca/"`: nenhuma resposta 404.

- [ ] **Step 6: ajustar se preciso**

Se os títulos em Barlow ficarem pequenos demais (a condensada ocupa menos largura que a Inter), aumentar `.section-title` para `2.8rem` e `.hero-title` para `3.9rem` em `css/styles.css` e repetir o Step 3. Commit: `fix(site): tamanho dos títulos com Barlow Condensed`.

- [ ] **Step 7: deixar o servidor rodando e entregar**

Não rodar `preview_stop`. Informar ao usuário: endereço `http://localhost:8090` e `http://localhost:8090/marca/`, lista de commits (`git log --oneline develop..HEAD`), os três arquivos de `percursos/` que ficaram de fora (e que basta rodar `node scripts/marca/apply-site.js` depois de commitá-los), e que nada foi enviado ao GitHub.
