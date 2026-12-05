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
