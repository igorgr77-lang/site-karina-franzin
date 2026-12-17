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
  // Foto em cima, pergunta grande embaixo (campanhas).
  foto(c, f, t, extra) {
    const base = f.V ? 900 : 600;
    extra.photo = { x: 0, y: 0, w: f.W, h: base };
    return [
      c.etiqueta && T('etiqueta', c.etiqueta, f.x, base + 50, f.w * 0.8, 44, 32, t.etiqueta),
      T('titulo', c.titulo, f.x, base + 110, f.w * 0.85, 270, f.V ? 100 : 88, t.titulo),
      c.texto && T('texto', c.texto, f.x, base + 400, f.w * 0.85, 160, f.V ? 40 : 36, t.texto),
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
