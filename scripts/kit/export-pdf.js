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
