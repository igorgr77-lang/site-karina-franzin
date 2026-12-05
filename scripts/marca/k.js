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
