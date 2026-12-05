// Exporta um design como PowerPoint: arte de fundo + foto + textos editáveis.
const PptxGenJS = require('pptxgenjs');
const { ROLES } = require('./config');
const { fontFace } = require('./fonts');

const IN = 1 / 96; // px -> polegadas
const PT = 0.75; // px -> pontos
// O Canva lê a entrelinha do PowerPoint multiplicada por 1,2 (teste de 05/12/2026).
const CANVA_LH = 1.2;

async function exportPptx(design, layouts, files, outFile) {
  const pptx = new PptxGenJS();
  const { w, h } = layouts[0];
  pptx.defineLayout({ name: 'KF', width: w * IN, height: h * IN });
  pptx.layout = 'KF';
  pptx.title = `Karina Franzin · ${design.titulo}`;
  layouts.forEach((L, i) => {
    const s = pptx.addSlide();
    s.addImage({ path: files[i].arte, altText: 'Arte de fundo Karina Franzin', x: 0, y: 0, w: w * IN, h: h * IN });
    if (L.photo) s.addImage({ path: files[i].foto, altText: 'Foto (troque pela sua)', x: L.photo.x * IN, y: L.photo.y * IN, w: L.photo.w * IN, h: L.photo.h * IN });
    for (const t of L.texts) {
      const r = ROLES[t.role];
      s.addText(r.upper ? t.text.toUpperCase() : t.text, {
        x: t.x * IN, y: t.y * IN, w: t.w * IN, h: t.h * IN,
        fontFace: fontFace(r), fontSize: t.size * PT, italic: r.italic, bold: r.weight >= 600,
        color: t.color.slice(1), align: t.align, valign: t.valign, margin: 0,
        lineSpacingMultiple: +(r.lh / CANVA_LH).toFixed(3), charSpacing: r.spacing ? +(r.spacing * t.size * PT).toFixed(1) : 0,
        fit: 'none', wrap: true,
      });
    }
  });
  await pptx.writeFile({ fileName: outFile });
}

module.exports = { exportPptx };
