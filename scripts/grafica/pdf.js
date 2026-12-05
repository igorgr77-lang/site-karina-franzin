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

module.exports = { exportPeca, exportLeiaMe };
