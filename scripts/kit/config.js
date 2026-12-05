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
const KIT_FORMAT = 'pptx';

module.exports = { ROOT, OUT_DIR, BUILD_DIR, C, PALETTE, FORMATS, ROLES, THEMES, NOME_CAP, K_PEQUENO, KIT_FORMAT };
