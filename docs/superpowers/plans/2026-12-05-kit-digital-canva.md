# Kit digital no Canva (etapa 2): plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 22 modelos de Instagram da Karina Franzin (5 designs) gerados por script e importados no Canva Pro do usuário, editáveis e fiéis à marca.

**Architecture:** Cada página é descrita em dados (`pages.js`) e vira um layout em pixels (`layouts.js`). O layout gera uma camada de arte fixa em PNG (`art.js`: fundo, K gigante, faixas, assinatura, botão) e, por cima, textos editáveis e foto substituível. Um exportador grava PowerPoint ou PDF (o formato é decidido no teste da Task 3). Os arquivos sobem ao GitHub e o conector do Canva importa por link.

**Tech Stack:** Node (CommonJS, como `scripts/marca/`), `sharp` (já instalado), `pptxgenjs`, `pdfkit`, `@fontsource/inter`, `@fontsource/barlow-condensed`, conector do Canva.

**Spec:** `docs/superpowers/specs/2026-12-05-kit-digital-canva-design.md` (e a da etapa 1: `docs/superpowers/specs/2026-12-05-identidade-visual-karina-franzin-design.md`).

## Global Constraints

- Cores só da paleta: `#ff6b35` laranja, `#1a1a1a` preto, `#ffffff` branco, `#f5f5f5` cinza claro, `#555555` cinza texto; tom sobre tom só `#f25a22` (sobre laranja) e `#262626` (sobre preto). Sem degradê, sombra ou brilho.
- Faixas na inclinação do K: dx/dy 0,9 (descem para a esquerda, como o braço de cima do K).
- O K aparece **uma vez por peça**: com K gigante a assinatura é o nome escrito `KARINA FRANZIN`; sem K gigante a assinatura é o K pequeno.
- Títulos Barlow Condensed 800 itálico em maiúsculas · etiquetas Barlow Condensed 600 maiúsculas com espaçamento largo · números Barlow Condensed 500 · texto corrido Inter 400/600.
- Feed e carrossel 1080×1350, margem 90px. Story e capa de Reels 1080×1920, margem 80px. Nos verticais, todo texto e assinatura ficam entre y 300 e y 1560 (cumpre a área segura da story, 250px no topo e 340px na base, e a faixa da capa de Reels, y 285–1635).
- Descritor da marca é sempre "Assessoria de Corrida". Tom de voz do `MANUAL_DE_MARCA.md`: acolhedor, ciência, consistência; nunca "sem dor, sem ganho".
- Nunca commitar arquivos que o usuário esteja editando fora deste trabalho (conferir `git status` antes de cada `git add`; adicionar só caminhos deste plano).
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Push na `main` (publicar o site) só com OK explícito do usuário.

## Mapa de arquivos

| Arquivo | Papel |
|---|---|
| `scripts/kit/config.js` | formatos, paleta, papéis de texto, temas, pasta de saída, formato escolhido |
| `scripts/kit/pages.js` | os 5 designs e as 22 páginas (conteúdo de exemplo e foto) |
| `scripts/kit/layouts.js` | `layoutPage(page, format)`: transforma conteúdo em caixas em pixels |
| `scripts/kit/art.js` | `artSvg(L)`, `renderArt(L, file)`, `preparePhoto(L, file)` |
| `scripts/kit/fonts.js` | caminhos dos arquivos de fonte (fontsource) e nomes para o PowerPoint |
| `scripts/kit/export-pptx.js` | `exportPptx(design, layouts, files, outFile)` |
| `scripts/kit/export-pdf.js` | `exportPdf(design, layouts, files, outFile)` |
| `scripts/kit/build.js` | gera tudo; `--formato=pptx|pdf|ambos`, `--so=<design>:<pagina>` |
| `scripts/kit/test-kit.js` | testes: `modelo`, `arte`, `arquivos` |
| `assets/marca/kit/*.pptx` ou `*.pdf` | arquivos importados pelo Canva (versionados) |
| `assets/marca/kit/build/` | PNG e JPG intermediários (fora do git) |

---

### Task 1: Modelo de dados e layouts (com teste)

**Files:**
- Create: `scripts/kit/config.js`, `scripts/kit/pages.js`, `scripts/kit/layouts.js`, `scripts/kit/test-kit.js`
- Modify: `package.json` (scripts), `.gitignore`, spec (2 desvios)

**Interfaces:**
- Produces: `layoutPage(page, formatKey) → L` com `L = { w, h, format, theme, art: { bg, kGigante: {color,x,y,h}|null, faixas: [{x,y0,y1,w,color}], assinatura: {tipo:'nome'|'k', color, x, y, h}, botao: {x,y,w,h,color}|null }, photo: {src,x,y,w,h}|null, texts: [{role,text,x,y,w,h,size,color,align,valign}] }`. `config.js` exporta `{ ROOT, OUT_DIR, BUILD_DIR, C, PALETTE, FORMATS, ROLES, THEMES, KIT_FORMAT, NOME_CAP }`. `pages.js` exporta um array de designs `{ id, titulo, format, pages: [{ id, layout, theme, photo?, c }] }`.

- [ ] **Step 1: `scripts/kit/config.js`**

```js
// Configuração do kit digital (etapa 2). Valores da spec da identidade visual.
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT_DIR = path.join(ROOT, 'assets', 'marca', 'kit');
const BUILD_DIR = path.join(OUT_DIR, 'build');

const C = {
  laranja: '#ff6b35', preto: '#1a1a1a', branco: '#ffffff',
  cinzaClaro: '#f5f5f5', cinzaTexto: '#555555',
  laranjaEscuro: '#f25a22', cinzaEscuro: '#262626', // tom sobre tom
};
const PALETTE = new Set(Object.values(C));

// area = faixa vertical onde ficam textos e assinatura.
const FORMATS = {
  feed: { w: 1080, h: 1350, m: 90, area: { top: 90, bottom: 1260 } },
  vertical: { w: 1080, h: 1920, m: 80, area: { top: 300, bottom: 1560 } },
};

// charW = largura média de um caractere em "em" (estimativa usada no teste de encaixe).
const ROLES = {
  titulo: { font: 'Barlow Condensed', weight: 800, italic: true, upper: true, lh: 0.95, spacing: 0, charW: 0.52 },
  etiqueta: { font: 'Barlow Condensed', weight: 600, italic: false, upper: true, lh: 1.1, spacing: 0.18, charW: 0.48 },
  numero: { font: 'Barlow Condensed', weight: 500, italic: false, upper: false, lh: 1.0, spacing: 0, charW: 0.46 },
  texto: { font: 'Inter', weight: 400, italic: false, upper: false, lh: 1.35, spacing: 0, charW: 0.55 },
  textoForte: { font: 'Inter', weight: 600, italic: false, upper: false, lh: 1.3, spacing: 0, charW: 0.58 },
};

const THEMES = {
  dicas: { bg: C.preto, kGigante: C.cinzaEscuro, assinatura: 'nome', marca: C.branco, etiqueta: C.laranja, titulo: C.branco, texto: C.branco, numero: C.laranja, faixas: 'cantoSup', faixaCores: [C.laranja, C.laranja] },
  resultados: { bg: C.preto, kGigante: null, assinatura: 'k', marca: C.branco, etiqueta: C.laranja, titulo: C.branco, texto: C.branco, numero: C.laranja, faixas: 'cantoInf', faixaCores: [C.laranja, C.laranja] },
  eventos: { bg: C.laranja, kGigante: C.laranjaEscuro, assinatura: 'nome', marca: C.preto, etiqueta: C.preto, titulo: C.branco, texto: C.preto, numero: C.preto, faixas: 'bordaEsq', faixaCores: [C.branco] },
  venda: { bg: C.branco, kGigante: null, assinatura: 'k', marca: C.laranja, etiqueta: C.laranja, titulo: C.preto, texto: C.cinzaTexto, numero: C.laranja, faixas: 'cantoSup', faixaCores: [C.preto, C.laranja], botao: C.laranja, botaoTexto: C.branco },
};

const NOME_CAP = 34; // altura das maiúsculas da assinatura escrita, em px
const K_PEQUENO = 64; // altura do K da assinatura, em px

// Formato que o Canva importa melhor: definido no teste da Task 3 ('pptx' ou 'pdf').
const KIT_FORMAT = null;

module.exports = { ROOT, OUT_DIR, BUILD_DIR, C, PALETTE, FORMATS, ROLES, THEMES, NOME_CAP, K_PEQUENO, KIT_FORMAT };
```

- [ ] **Step 2: `scripts/kit/pages.js`**

```js
// Os 5 designs do kit (22 páginas). Textos de exemplo no tom de voz da marca.
// Fotos: imagens do próprio site, só para mostrar como fica.
const FOTO = {
  resultado: 'assets/img/resultados/aluna-primeiro-lugar-corrida-karina-franzin-2.webp',
  depoimento: 'assets/img/resultados/aluna-assessoria-corrida-karina-franzin-1.webp',
  storyResultado: 'assets/img/resultados/aluna-podio-geral-assessoria-corrida-karina-franzin-2.webp',
  reelsResultado: 'assets/img/resultados/alunos-assessoria-corrida-karina-franzin-1.webp',
};

module.exports = [
  {
    id: 'feed', titulo: 'Feed', format: 'feed', pages: [
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.resultado, c: { etiqueta: 'Recorde pessoal', nome: 'Nome do aluno · 10K de Novo Horizonte', tempo: '47:12' } },
      { id: 'depoimento', layout: 'depoimento', theme: 'resultados', photo: FOTO.depoimento, c: { frase: '“Nunca pensei que fosse correr 10K. Hoje eu corro sem dor e com prazer.”', nome: 'Nome do aluno', detalhe: 'Aluno há 2 anos' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Treinão · inscrições abertas', titulo: 'Treinão do Lago', data: 'SÁB 14/12 · 6H', local: 'Lago Assary, Votuporanga' } },
      { id: 'oferta', layout: 'oferta', theme: 'venda', c: { etiqueta: 'Assessoria online', titulo: 'Seu primeiro 10K com plano', texto: 'Treino feito para a sua rotina\nAcompanhamento de perto\nCiência e prevenção de lesões', cta: 'Chama no WhatsApp' } },
    ],
  },
  {
    id: 'carrossel-dicas', titulo: 'Carrossel Dicas', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica de treino', titulo: '3 erros que travam o seu pace', texto: 'E o que fazer no lugar de cada um.', dica: 'Arrasta para o lado' } },
      { id: 'dica-1', layout: 'interna', theme: 'dicas', c: { numero: '01', titulo: 'Correr forte todo dia', texto: 'O corpo evolui no descanso. Intercale treinos fortes com rodagens leves.' } },
      { id: 'dica-2', layout: 'interna', theme: 'dicas', c: { numero: '02', titulo: 'Pular o fortalecimento', texto: 'Músculo forte protege joelho e quadril. Duas sessões por semana já fazem diferença.' } },
      { id: 'dica-3', layout: 'interna', theme: 'dicas', c: { numero: '03', titulo: 'Copiar o treino dos outros', texto: 'Cada corpo tem um ritmo. Treino bom é o que respeita a sua rotina e o seu histórico.' } },
      { id: 'final', layout: 'final', theme: 'dicas', c: { titulo: 'Salve e mande para quem corre com você', texto: 'Um passo de cada vez. Bora treinar?' } },
    ],
  },
  {
    id: 'carrossel-venda', titulo: 'Carrossel Venda', format: 'feed', pages: [
      { id: 'capa', layout: 'capa', theme: 'venda', c: { etiqueta: 'Assessoria de Corrida', titulo: 'Treina sozinho e não evolui?', dica: 'Arrasta para o lado' } },
      { id: 'dor', layout: 'texto', theme: 'venda', c: { etiqueta: 'O problema', titulo: 'Planilha pronta não conhece você', texto: 'Sem ajuste, o treino vira cansaço, dor e vontade de desistir.' } },
      { id: 'solucao', layout: 'texto', theme: 'venda', c: { etiqueta: 'A solução', titulo: 'Treino inteligente, feito para você', texto: 'Ciência do treinamento e fisioterapia para evoluir com saúde e sem lesão.' } },
      { id: 'planos', layout: 'planos', theme: 'venda', c: { etiqueta: 'Os planos', titulo: 'Online ou presencial', bloco1: 'Online', texto1: 'Para correr de qualquer lugar, com planilha ajustada toda semana.', bloco2: 'Presencial', texto2: 'Treinos em grupo em Votuporanga, com a Karina ao seu lado.' } },
      { id: 'cta', layout: 'cta', theme: 'venda', c: { titulo: 'Bora começar?', texto: 'Me chama e a gente monta o seu plano.', cta: 'Chama no WhatsApp' } },
    ],
  },
  {
    id: 'stories', titulo: 'Stories', format: 'vertical', pages: [
      { id: 'dica', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica rápida', titulo: 'Rodagem leve é treino, sim', texto: 'Se dá para conversar, o ritmo está certo.' } },
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.storyResultado, c: { etiqueta: 'Pódio', nome: 'Nome do aluno · 5K de Votuporanga', tempo: '22:40' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Faltam 3 dias', titulo: 'Treinão do Lago', data: 'SÁB 14/12 · 6H', local: 'Lago Assary, Votuporanga' } },
      { id: 'venda', layout: 'cta', theme: 'venda', c: { titulo: 'Vagas abertas na assessoria', texto: 'Online ou presencial. Toque no link e fale comigo.', link: 'Toque no link' } },
    ],
  },
  {
    id: 'capas-reels', titulo: 'Capas de Reels', format: 'vertical', pages: [
      { id: 'dica', layout: 'capa', theme: 'dicas', c: { etiqueta: 'Dica de treino', titulo: 'Como respirar correndo' } },
      { id: 'resultado', layout: 'resultado', theme: 'resultados', photo: FOTO.reelsResultado, c: { etiqueta: 'Resultado', nome: 'Meia maratona de Rio Preto', tempo: '1:42:05' } },
      { id: 'evento', layout: 'evento', theme: 'eventos', c: { etiqueta: 'Como foi', titulo: 'Treinão do Lago', data: 'SÁB 14/12', local: 'Lago Assary, Votuporanga' } },
      { id: 'venda', layout: 'capa', theme: 'venda', c: { etiqueta: 'Assessoria de Corrida', titulo: 'Por que treinar com a Karina' } },
    ],
  },
];
```

- [ ] **Step 3: escrever o teste `modelo` em `scripts/kit/test-kit.js`** (ainda sem `layouts.js`, deve falhar)

```js
// Testes do kit digital. Uso: node scripts/kit/test-kit.js [modelo|arte|arquivos]
const fs = require('fs');
const path = require('path');
const { ROOT, OUT_DIR, BUILD_DIR, PALETTE, FORMATS, ROLES, KIT_FORMAT } = require('./config');
const designs = require('./pages');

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
  for (const d of designs) for (const p of d.pages) all.push({ d, p, L: layoutPage(p, d.format) });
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

const nFails = () => fails.length;
module.exports = { estimateLines, boxTouchesFaixa };

process.on('exit', () => {
  if (nFails()) { console.log(fails.map((f) => `  - ${f}`).join('\n')); process.exitCode = 1; }
});
```

- [ ] **Step 4: rodar e ver falhar**

Run: `node scripts/kit/test-kit.js modelo`
Expected: erro `Cannot find module './layouts'`.

- [ ] **Step 5: `scripts/kit/layouts.js`**

```js
// Transforma o conteúdo de uma página em caixas em pixels.
const path = require('path');
const { ROOT, FORMATS, THEMES, NOME_CAP, K_PEQUENO } = require('./config');
const { K_BOX } = require('../marca/k');
const wp = require('../marca/wordmark-paths.json');

const nomeWidth = (() => {
  const s = NOME_CAP / wp.nome.cap;
  return Math.ceil(wp.nome.glyphs.reduce((a, g) => a + g.adv, 0) * s);
})();
const kW = (h) => (h * K_BOX.w) / K_BOX.h;

function frame(fmt) {
  const F = FORMATS[fmt];
  return { W: F.w, H: F.h, x: F.m, w: F.w - 2 * F.m, top: F.area.top, bot: F.area.bottom, V: fmt === 'vertical' };
}
const T = (role, text, x, y, w, h, size, color, align = 'left', valign = 'top') => ({ role, text, x, y, w, h, size, color, align, valign });

function faixasDo(t, W, H) {
  const [c1, c2 = c1] = t.faixaCores;
  if (t.faixas === 'cantoSup') return [{ x: W + 40, y0: 0, y1: 330, w: 46, color: c1 }, { x: W + 120, y0: 0, y1: 330, w: 24, color: c2 }];
  if (t.faixas === 'cantoInf') return [{ x: W + 100, y0: H - 280, y1: H, w: 44, color: c1 }, { x: W + 180, y0: H - 280, y1: H, w: 22, color: c2 }];
  if (t.faixas === 'bordaEsq') return [{ x: 150, y0: 0, y1: 300, w: 26, color: c1 }];
  return [];
}

const LAYOUTS = {
  capa(c, f, t) {
    return [
      T('etiqueta', c.etiqueta, f.x, f.top + 40, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, f.V ? 620 : 520, f.V ? 140 : 118, t.titulo),
      c.texto && T('texto', c.texto, f.x, f.top + (f.V ? 780 : 660), f.w * 0.8, 140, f.V ? 40 : 36, t.texto),
      c.dica && T('etiqueta', c.dica, f.x + f.w - 400, f.bot - 44, 400, 44, 28, t.etiqueta, 'right'),
    ];
  },
  interna(c, f, t) {
    return [
      T('numero', c.numero, f.x, f.top + 20, 400, 240, 220, t.numero),
      T('titulo', c.titulo, f.x, f.top + 300, f.w * 0.8, 300, 84, t.titulo),
      T('texto', c.texto, f.x, f.top + 640, f.w * 0.85, 360, 38, t.texto),
    ];
  },
  texto(c, f, t) {
    return [
      T('etiqueta', c.etiqueta, f.x, f.top + 40, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, 420, 110, t.titulo),
      T('texto', c.texto, f.x, f.top + 580, f.w * 0.85, 420, 40, t.texto),
    ];
  },
  final(c, f, t) {
    return [
      T('titulo', c.titulo, f.x, f.top + 200, f.w * 0.8, 460, 110, t.titulo),
      T('texto', c.texto, f.x, f.top + 700, f.w * 0.85, 200, 38, t.texto),
    ];
  },
  resultado(c, f, t, extra) {
    const base = f.V ? 1100 : 780;
    extra.photo = { x: 0, y: 0, w: f.W, h: base };
    return [
      T('etiqueta', c.etiqueta, f.x, base + 50, f.w * 0.8, 44, 32, t.etiqueta),
      T('textoForte', c.nome, f.x, base + 104, f.w * 0.8, 52, 32, t.texto),
      T('numero', c.tempo, f.x, base + 170, 640, 200, 190, t.numero),
    ];
  },
  depoimento(c, f, t, extra) {
    extra.photo = { x: f.x, y: f.top + 20, w: 340, h: 340 };
    return [
      T('texto', c.frase, f.x, f.top + 420, f.w * 0.9, 440, f.V ? 50 : 46, t.texto),
      T('etiqueta', c.nome, f.x, f.top + 900, f.w * 0.8, 44, 32, t.etiqueta),
      T('texto', c.detalhe, f.x, f.top + 952, f.w * 0.8, 50, 32, t.texto),
    ];
  },
  evento(c, f, t) {
    return [
      T('etiqueta', c.etiqueta, f.x, f.top + 40, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, 400, f.V ? 140 : 130, t.titulo),
      T('numero', c.data, f.x, f.top + (f.V ? 600 : 540), f.w * 0.8, 90, 80, t.numero),
      T('textoForte', c.local, f.x, f.top + (f.V ? 710 : 650), f.w * 0.8, 110, 40, t.texto),
    ];
  },
  oferta(c, f, t, extra) {
    extra.botao = { x: f.x, y: f.bot - 210, w: 540, h: 100, color: t.botao };
    return [
      T('etiqueta', c.etiqueta, f.x, f.top + 40, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, 380, 112, t.titulo),
      T('texto', c.texto, f.x, f.top + 530, f.w * 0.85, 300, 38, t.texto),
      T('etiqueta', c.cta, f.x, f.bot - 210, 540, 100, 34, t.botaoTexto, 'center', 'middle'),
    ];
  },
  planos(c, f, t) {
    return [
      T('etiqueta', c.etiqueta, f.x, f.top + 40, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, 260, 100, t.titulo),
      T('etiqueta', c.bloco1, f.x, f.top + 420, f.w * 0.8, 44, 32, t.etiqueta),
      T('texto', c.texto1, f.x, f.top + 474, f.w * 0.85, 160, 36, t.texto),
      T('etiqueta', c.bloco2, f.x, f.top + 680, f.w * 0.8, 44, 32, t.etiqueta),
      T('texto', c.texto2, f.x, f.top + 734, f.w * 0.85, 160, 36, t.texto),
    ];
  },
  cta(c, f, t, extra) {
    const out = [
      T('titulo', c.titulo, f.x, f.top + 110, f.w * 0.8, 400, 116, t.titulo),
      T('texto', c.texto, f.x, f.top + 560, f.w * 0.85, 200, 38, t.texto),
    ];
    if (c.cta) {
      extra.botao = { x: f.x, y: f.bot - 210, w: 540, h: 100, color: t.botao };
      out.push(T('etiqueta', c.cta, f.x, f.bot - 210, 540, 100, 34, t.botaoTexto, 'center', 'middle'));
    } else if (c.link) {
      out.push(T('etiqueta', c.link, f.x, f.bot - 200, f.w * 0.8, 44, 32, t.etiqueta));
    }
    return out;
  },
};

function layoutPage(page, fmt) {
  const f = frame(fmt);
  const t = THEMES[page.theme];
  if (!t) throw new Error(`tema desconhecido: ${page.theme}`);
  const fn = LAYOUTS[page.layout];
  if (!fn) throw new Error(`layout desconhecido: ${page.layout}`);
  const extra = { photo: null, botao: null };
  const texts = fn(page.c, f, t, extra).filter(Boolean);
  let kGigante = null;
  if (t.kGigante) {
    const h = Math.round(f.H * 0.9);
    kGigante = { color: t.kGigante, x: Math.round(f.W - kW(h) * 0.6), y: Math.round(f.H - h * 0.75), h };
  }
  const assinatura = t.assinatura === 'nome'
    ? { tipo: 'nome', color: t.marca, x: f.x, y: f.bot - NOME_CAP, w: nomeWidth, h: NOME_CAP }
    : { tipo: 'k', color: t.marca, x: f.x, y: f.bot - K_PEQUENO, w: Math.ceil(kW(K_PEQUENO)), h: K_PEQUENO };
  return {
    w: f.W, h: f.H, format: fmt, theme: page.theme,
    art: { bg: t.bg, kGigante, faixas: faixasDo(t, f.W, f.H), assinatura, botao: extra.botao },
    photo: page.photo && extra.photo ? { src: path.join(ROOT, page.photo), ...extra.photo } : null,
    texts,
  };
}

module.exports = { layoutPage, LAYOUTS, nomeWidth };
```

- [ ] **Step 6: rodar e ver passar**

Run: `node scripts/kit/test-kit.js modelo`
Expected: `✓ modelo`, saída 0. Se algum texto "não cabe" ou "encosta numa faixa", ajustar o tamanho/caixa daquela página em `layouts.js` (nunca relaxar o teste) e rodar de novo.

- [ ] **Step 7: scripts no `package.json`, `.gitignore` e desvios na spec**

No `package.json`, em `"scripts"`, acrescentar:
```json
"kit": "node scripts/kit/build.js",
"test:kit": "node scripts/kit/test-kit.js"
```
No `.gitignore`, acrescentar a linha `assets/marca/kit/build/`.
Na spec, seção 3, linha Resultados: trocar "faixa laranja diagonal saindo da borda esquerda" por "feixe de 2 faixas laranja no canto inferior direito, sobre a base preta". Seção 5 item 3: trocar "no GitHub (develop)" por "no GitHub (branch `feat/kit-digital`; vão para a develop no fim)".

- [ ] **Step 8: commit**

```bash
git add scripts/kit/config.js scripts/kit/pages.js scripts/kit/layouts.js scripts/kit/test-kit.js package.json .gitignore docs/superpowers/specs/2026-12-05-kit-digital-canva-design.md
git commit -m "feat(kit): modelo de dados e layouts dos 22 modelos com teste"
```

---

### Task 2: Camada de arte em PNG

**Files:**
- Create: `scripts/kit/art.js`
- Modify: `scripts/kit/test-kit.js` (grupo `arte`)

**Interfaces:**
- Consumes: `layoutPage` e `L` da Task 1; `K_PATH`, `K_BOX` de `scripts/marca/k.js`; `wordmark-paths.json` (`nome`: `{ upm, cap, glyphs: [{ ch, d, adv }] }`, glifos com y para baixo e linha de base em y=0).
- Produces: `artSvg(L) → string`; `renderArt(L, file) → Promise<void>` (PNG 2× : 2160×2700 ou 2160×3840); `preparePhoto(L, file) → Promise<void>` (JPG 2× do tamanho da caixa, recorte "cover"); `buildFiles(designs) → Promise<Map<string, {arte, foto}>>` com chave `"<design>:<pagina>"`.

- [ ] **Step 1: teste do grupo `arte`** (acrescentar em `test-kit.js`, antes de `const nFails`)

```js
if (roda('arte')) {
  const sharp = require('sharp');
  const { buildFiles } = require('./art');
  (async () => {
    const files = await buildFiles(designs);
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
```

- [ ] **Step 2: rodar e ver falhar**

Run: `node scripts/kit/test-kit.js arte`
Expected: `Cannot find module './art'`.

- [ ] **Step 3: `scripts/kit/art.js`**

```js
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
```

- [ ] **Step 4: rodar e ver passar**

Run: `node scripts/kit/test-kit.js arte`
Expected: `✓ arte`.

- [ ] **Step 5: conferir a arte com os olhos**

Abrir com Read: `assets/marca/kit/build/carrossel-dicas-capa-arte.png`, `feed-evento-arte.png`, `feed-oferta-arte.png`, `stories-resultado-arte.png`. Conferir: K gigante cortado no canto inferior direito (Dicas, Eventos); faixas na inclinação do K e sem cruzar onde vão os textos; assinatura no canto inferior esquerdo; um K só por peça; botão laranja arredondado na oferta. Se algo estiver errado, corrigir em `layouts.js`/`art.js` e repetir os Steps 4 e 5.

- [ ] **Step 6: commit**

```bash
git add scripts/kit/art.js scripts/kit/test-kit.js
git commit -m "feat(kit): camada de arte (fundo, K gigante, faixas, assinatura) em PNG"
```

---

### Task 3: Exportadores e teste de formato no Canva

**Files:**
- Create: `scripts/kit/fonts.js`, `scripts/kit/export-pptx.js`, `scripts/kit/export-pdf.js`, `scripts/kit/build.js`
- Modify: `package.json` (devDependencies), `scripts/kit/config.js` (`KIT_FORMAT`), spec (resultado do teste)

**Interfaces:**
- Consumes: `layoutPage`, `buildFiles`, `ROLES`.
- Produces: `exportPptx(design, layouts, files, outFile) → Promise`; `exportPdf(design, layouts, files, outFile) → Promise`; CLI `node scripts/kit/build.js --formato=pptx|pdf|ambos [--so=<design>:<pagina>]`. Com `--so`, grava `assets/marca/kit/teste-<design>-<pagina>.<ext>`; sem `--so`, grava `assets/marca/kit/<design>.<ext>`.

- [ ] **Step 1: instalar as bibliotecas**

Run: `npm install --save-dev pptxgenjs pdfkit @fontsource/inter @fontsource/barlow-condensed`
Expected: as 4 aparecem em `devDependencies`. Conferir os arquivos de fonte: `ls node_modules/@fontsource/barlow-condensed/files | grep -E "latin-(500|600|800)-(normal|italic).woff$"` e `ls node_modules/@fontsource/inter/files | grep -E "latin-(400|600)-normal.woff$"`. Se algum nome for diferente, ajustar `fonts.js` no Step 2.

- [ ] **Step 2: `scripts/kit/fonts.js`**

```js
// Arquivos de fonte (para o PDF) e nomes de família (para o PowerPoint).
const path = require('path');
const { ROOT } = require('./config');

const FS = (pkg, file) => path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file);
const PESO = { 400: '', 500: 'Medium', 600: 'SemiBold', 800: 'ExtraBold' };

const key = (r) => `${r.font}-${r.weight}-${r.italic ? 'i' : 'n'}`;
function fontFile(r) {
  const pkg = r.font === 'Inter' ? 'inter' : 'barlow-condensed';
  return FS(pkg, `${pkg}-latin-${r.weight}-${r.italic ? 'italic' : 'normal'}.woff`);
}
// Nome da família como aparece no PowerPoint e no Canva, ex.: "Barlow Condensed ExtraBold".
const fontFace = (r) => `${r.font} ${PESO[r.weight]}`.trim();

module.exports = { key, fontFile, fontFace };
```

- [ ] **Step 3: `scripts/kit/export-pptx.js`**

```js
// Exporta um design como PowerPoint: arte de fundo + foto + textos editáveis.
const PptxGenJS = require('pptxgenjs');
const { ROLES } = require('./config');
const { fontFace } = require('./fonts');

const IN = 1 / 96; // px -> polegadas
const PT = 0.75; // px -> pontos

async function exportPptx(design, layouts, files, outFile) {
  const pptx = new PptxGenJS();
  const { w, h } = layouts[0];
  pptx.defineLayout({ name: 'KF', width: w * IN, height: h * IN });
  pptx.layout = 'KF';
  pptx.title = `Karina Franzin · ${design.titulo}`;
  layouts.forEach((L, i) => {
    const s = pptx.addSlide();
    s.addImage({ path: files[i].arte, x: 0, y: 0, w: w * IN, h: h * IN });
    if (L.photo) s.addImage({ path: files[i].foto, x: L.photo.x * IN, y: L.photo.y * IN, w: L.photo.w * IN, h: L.photo.h * IN });
    for (const t of L.texts) {
      const r = ROLES[t.role];
      s.addText(r.upper ? t.text.toUpperCase() : t.text, {
        x: t.x * IN, y: t.y * IN, w: t.w * IN, h: t.h * IN,
        fontFace: fontFace(r), fontSize: t.size * PT, italic: r.italic, bold: false,
        color: t.color.slice(1), align: t.align, valign: t.valign, margin: 0,
        lineSpacingMultiple: r.lh, charSpacing: r.spacing ? +(r.spacing * t.size * PT).toFixed(1) : 0,
        fit: 'none', wrap: true,
      });
    }
  });
  await pptx.writeFile({ fileName: outFile });
}

module.exports = { exportPptx };
```

- [ ] **Step 4: `scripts/kit/export-pdf.js`**

```js
// Exporta um design como PDF com fontes embutidas: arte + foto + textos (texto real, não contorno).
const fs = require('fs');
const PDFDocument = require('pdfkit');
const { ROLES } = require('./config');
const { key, fontFile } = require('./fonts');

const K = 0.75; // 1080px -> 810pt, que o Canva lê como 1080px

function exportPdf(design, layouts, files, outFile) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ autoFirstPage: false, info: { Title: `Karina Franzin · ${design.titulo}` } });
    Object.values(ROLES).forEach((r) => doc.registerFont(key(r), fontFile(r)));
    const out = fs.createWriteStream(outFile);
    out.on('finish', resolve);
    out.on('error', reject);
    doc.pipe(out);
    layouts.forEach((L, i) => {
      doc.addPage({ size: [L.w * K, L.h * K], margin: 0 });
      doc.image(files[i].arte, 0, 0, { width: L.w * K, height: L.h * K });
      if (L.photo) doc.image(files[i].foto, L.photo.x * K, L.photo.y * K, { width: L.photo.w * K, height: L.photo.h * K });
      for (const t of L.texts) {
        const r = ROLES[t.role];
        const txt = r.upper ? t.text.toUpperCase() : t.text;
        const size = t.size * K;
        doc.font(key(r)).fontSize(size).fillColor(t.color);
        const opts = { width: t.w * K, align: t.align, lineGap: (r.lh - 1.2) * size, characterSpacing: r.spacing * size };
        let y = t.y * K;
        if (t.valign === 'middle') y += (t.h * K - doc.heightOfString(txt, opts)) / 2;
        doc.text(txt, t.x * K, y, opts);
      }
    });
    doc.end();
  });
}

module.exports = { exportPdf };
```

- [ ] **Step 5: `scripts/kit/build.js`**

```js
// Gera o kit. Uso: node scripts/kit/build.js [--formato=pptx|pdf|ambos] [--so=<design>:<pagina>]
const fs = require('fs');
const path = require('path');
const { OUT_DIR, KIT_FORMAT } = require('./config');
const designs = require('./pages');
const { layoutPage } = require('./layouts');
const { buildFiles } = require('./art');
const { exportPptx } = require('./export-pptx');
const { exportPdf } = require('./export-pdf');

const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=')[1];
const formato = arg('formato') || KIT_FORMAT;
if (!['pptx', 'pdf', 'ambos'].includes(formato)) {
  console.error('Defina --formato=pptx|pdf|ambos (ou KIT_FORMAT em config.js).');
  process.exit(1);
}
const so = arg('so');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let alvo = designs;
  if (so) {
    const [dId, pId] = so.split(':');
    alvo = designs.filter((d) => d.id === dId).map((d) => ({ ...d, pages: d.pages.filter((p) => p.id === pId) }));
    if (!alvo.length || !alvo[0].pages.length) throw new Error(`página não encontrada: ${so}`);
  }
  const files = await buildFiles(alvo);
  const exts = formato === 'ambos' ? ['pptx', 'pdf'] : [formato];
  for (const d of alvo) {
    const layouts = d.pages.map((p) => layoutPage(p, d.format));
    const fl = d.pages.map((p) => files.get(`${d.id}:${p.id}`));
    for (const ext of exts) {
      const nome = so ? `teste-${d.id}-${d.pages[0].id}.${ext}` : `${d.id}.${ext}`;
      const out = path.join(OUT_DIR, nome);
      await (ext === 'pptx' ? exportPptx : exportPdf)(d, layouts, fl, out);
      console.log(`✓ ${path.relative(process.cwd(), out)} (${d.pages.length} pág.)`);
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
```

- [ ] **Step 6: gerar a página de teste nos dois formatos**

Run: `node scripts/kit/build.js --formato=ambos --so=carrossel-dicas:capa`
Expected: `assets/marca/kit/teste-carrossel-dicas-capa.pptx` e `.pdf` criados.

- [ ] **Step 7: commit e push do branch** (os arquivos precisam de link público para o Canva)

```bash
git add scripts/kit/fonts.js scripts/kit/export-pptx.js scripts/kit/export-pdf.js scripts/kit/build.js package.json package-lock.json assets/marca/kit/teste-carrossel-dicas-capa.pptx assets/marca/kit/teste-carrossel-dicas-capa.pdf
git commit -m "feat(kit): exportadores PowerPoint e PDF e página de teste"
git push -u origin feat/kit-digital
```
Links: `https://raw.githubusercontent.com/igorgr77-lang/site-karina-franzin/feat/kit-digital/assets/marca/kit/teste-carrossel-dicas-capa.pptx` e o mesmo com `.pdf`. Conferir com `curl -sI <link> | head -1` → `200`.

- [ ] **Step 8: conectar o Canva**

Pedir ao usuário que conecte o Canva (cartão de conector, `suggest_connectors` com o id `eb9240f2-e1c1-43c1-828f-0fda40c22e4c`). Depois, carregar as ferramentas do Canva com ToolSearch e ler as descrições delas (importar por link, conferir status da importação, exportar, pastas, enviar arquivo, Kit de Marca, edição).

- [ ] **Step 9: importar as duas versões e comparar**

Importar os dois links como designs "TESTE PPTX · Capa Dicas" e "TESTE PDF · Capa Dicas"; esperar a importação terminar; exportar cada um em PNG e abrir com Read; ler o conteúdo do design (textos) pelo conector. Para cada versão, anotar:
1. medida: 1080×1350;
2. fonte do título: Barlow Condensed ExtraBold itálico (não trocada por outra);
3. cada caixa de texto chega como **um bloco só** e editável;
4. posição e cor iguais à arte original (`carrossel-dicas-capa-arte.png` + textos).

Se o PowerPoint trocar a fonte, gerar uma variante com `fontFace: 'Barlow Condensed'` + `bold: true` (mudar só `fontFace()`/`bold` em `export-pptx.js`), subir e importar de novo antes de decidir.

- [ ] **Step 10: decidir e registrar**

- Escolher o formato que cumprir os 4 itens (empate: PowerPoint, que costuma manter blocos de texto).
- Em `config.js`, definir `const KIT_FORMAT = 'pptx';` (ou `'pdf'`).
- Na spec, seção 5 item 2, acrescentar: "Resultado do teste (data): <formato> — <o que cada um fez>".
- Apagar os dois designs de teste no Canva só se o usuário concordar (perguntar).
- **Se nenhum formato cumprir os itens 2 e 3: parar e falar com o usuário**, mostrando os PNGs exportados.

```bash
git add scripts/kit/config.js docs/superpowers/specs/2026-12-05-kit-digital-canva-design.md
git commit -m "docs(kit): formato escolhido no teste de importação do Canva"
```

---

### Task 4: Gerar o kit completo

**Files:**
- Modify: `scripts/kit/test-kit.js` (grupo `arquivos`)
- Create: `assets/marca/kit/<design>.<ext>` (5 arquivos)

**Interfaces:**
- Consumes: `KIT_FORMAT` definido na Task 3; CLI `build.js`.

- [ ] **Step 1: teste do grupo `arquivos`** (acrescentar em `test-kit.js`, antes de `const nFails`)

```js
if (roda('arquivos')) {
  check(['pptx', 'pdf'].includes(KIT_FORMAT), `KIT_FORMAT definido (está ${KIT_FORMAT})`);
  for (const d of designs) {
    const file = path.join(OUT_DIR, `${d.id}.${KIT_FORMAT}`);
    if (!fs.existsSync(file)) { check(false, `falta ${path.relative(ROOT, file)}`); continue; }
    const buf = fs.readFileSync(file).toString('latin1');
    const n = KIT_FORMAT === 'pptx'
      ? new Set(buf.match(/ppt\/slides\/slide\d+\.xml/g) || []).size
      : (buf.match(/\/Type\s*\/Page[^s]/g) || []).length;
    check(n === d.pages.length, `${d.id}: ${n} páginas no arquivo (esperado ${d.pages.length})`);
  }
  console.log(`${fails.length ? '✗' : '✓'} arquivos`);
}
```

- [ ] **Step 2: rodar e ver falhar**

Run: `node scripts/kit/test-kit.js arquivos`
Expected: `✗ arquivos` com "falta assets/marca/kit/feed.<ext>" (e os outros 4).

- [ ] **Step 3: gerar**

Run: `node scripts/kit/build.js`
Expected: 5 linhas `✓ assets/marca/kit/<design>.<ext> (N pág.)` com N = 4, 5, 5, 4, 4.

- [ ] **Step 4: rodar todos os testes**

Run: `node scripts/kit/test-kit.js && npm test && npm run test:marca`
Expected: `✓ modelo`, `✓ arte`, `✓ arquivos`; `9997`+ verificações com 0 falhas; 6 grupos da marca com ✓.

- [ ] **Step 5: commit e push**

```bash
git rm -q assets/marca/kit/teste-carrossel-dicas-capa.pptx assets/marca/kit/teste-carrossel-dicas-capa.pdf
git add scripts/kit/test-kit.js assets/marca/kit/
git status --short assets/marca/kit/   # só os 5 arquivos do formato escolhido (build/ fica fora pelo .gitignore)
git commit -m "feat(kit): 5 designs do Instagram (22 modelos) gerados"
git push
```

---

### Task 5: Importar no Canva e montar o Kit de Marca

**Files:** nenhum no repositório (trabalho na conta do Canva), salvo correções em `layouts.js`/`pages.js` se a comparação mostrar problema.

- [ ] **Step 1: pasta** "Kit Karina Franzin" na conta do Canva (criar pelo conector).

- [ ] **Step 2: importar os 5 designs** pelos links `https://raw.githubusercontent.com/igorgr77-lang/site-karina-franzin/feat/kit-digital/assets/marca/kit/<design>.<ext>`, com os nomes "Feed", "Carrossel Dicas", "Carrossel Venda", "Stories", "Capas de Reels"; esperar cada importação terminar e mover para a pasta.

- [ ] **Step 3: comparar página por página**

Exportar cada design em PNG (todas as páginas) e abrir com Read. Para cada página, conferir: fonte certa, texto dentro da caixa, cor, posição, um K por peça, nada fora da área segura nas verticais. Problema que vem do modelo: corrigir em `layouts.js`/`pages.js`, rodar `node scripts/kit/build.js && node scripts/kit/test-kit.js`, commitar, dar push e reimportar só aquele design. Problema que só o Canva cria (ex.: espaçamento entre linhas): corrigir pelas ferramentas de edição do conector e anotar o ajuste na spec.

- [ ] **Step 4: logos na conta**

Enviar como arquivos da conta (pelo conector, por link da `main`):
`https://raw.githubusercontent.com/igorgr77-lang/site-karina-franzin/main/assets/marca/png/kf-selo-colorido-1024.png`, `.../kf-horizontal-claro-1024.png`, `.../kf-horizontal-escuro-1024.png`, `.../kf-k-laranja-1024.png`, `.../kf-k-branco-1024.png`, `.../kf-k-preto-1024.png`.

- [ ] **Step 5: Kit de Marca**

Se o conector permitir editar o Kit de Marca: cores `#ff6b35`, `#1a1a1a`, `#ffffff`, `#f5f5f5`, `#555555`; fontes Barlow Condensed ExtraBold itálico (título), Barlow Condensed SemiBold (subtítulo), Inter (corpo); logos do Step 4. Se não permitir: escrever o passo a passo para o usuário (Canva → Marca → Kit de Marca → Cores / Fontes / Logos, com os valores acima) e incluí-lo no manual (Task 6).

---

### Task 6: Manual, memória e entrega

**Files:**
- Modify: `MANUAL_DE_MARCA.md`
- Modify: memória `identidade-visual.md` (pasta de memória do projeto)

- [ ] **Step 1: seção no `MANUAL_DE_MARCA.md`**, depois da seção 2 (identidade visual), com o título `### Modelos no Canva (Instagram)` e este conteúdo:

```markdown
### Modelos no Canva (Instagram)

Pasta **Kit Karina Franzin** no Canva: Feed, Carrossel Dicas, Carrossel Venda, Stories e Capas de Reels (22 modelos).

**Como usar:** abra o design, duplique a página do modelo (⋯ → Duplicar página), troque o texto e a foto (arraste a foto nova em cima da antiga) e baixe em PNG.

**Cor por tema:** Dicas em preto · Resultados com foto · Eventos em laranja · Venda em branco.

**Regras:**
- O K aparece uma vez por peça: com o K gigante no fundo, a assinatura é o nome escrito; sem ele, a assinatura é o K pequeno.
- Não mova a arte de fundo (K, faixas, assinatura); edite só textos e fotos.
- Stories: nada importante nos 250px de cima nem nos 340px de baixo. Capas de Reels: título no meio da imagem, que é o que aparece no perfil.
- Títulos curtos (até 6 palavras). Se não couber, encurte o texto em vez de diminuir a fonte.

**Refazer os modelos** (quando a marca mudar): `npm run kit` gera os arquivos em `assets/marca/kit/`; depois importe de novo no Canva.
```
Se o Kit de Marca não pôde ser preenchido pelo conector, acrescentar o passo a passo da Task 5 Step 5 logo abaixo.

- [ ] **Step 2: testes finais**

Run: `node scripts/kit/test-kit.js && npm test && npm run test:marca`
Expected: tudo ✓, 0 falhas.

- [ ] **Step 3: commit**

```bash
git add MANUAL_DE_MARCA.md
git commit -m "docs(marca): como usar os modelos do Canva"
git push
```

- [ ] **Step 4: memória**

Atualizar `identidade-visual.md`: etapa 2 feita (data, formato escolhido no teste, pasta "Kit Karina Franzin" no Canva, `npm run kit` para refazer), etapa 3 pendente; e a linha do `MEMORY.md`.

- [ ] **Step 5: integrar**

Seguir a skill superpowers:finishing-a-development-branch. Perguntar ao usuário antes de juntar na develop e na main (a `main` publica o site; o kit só acrescenta arquivos em `assets/marca/kit/`, sem mudar páginas). Depois de juntar, os links de importação podem passar a apontar para a `main`.
