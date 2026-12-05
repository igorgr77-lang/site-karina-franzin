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
