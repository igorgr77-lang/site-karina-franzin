// Gera o kit. Uso: node scripts/kit/build.js [--formato=pptx|pdf|ambos] [--so=<design>:<pagina>] [--campanha=<id>]
const fs = require('fs');
const path = require('path');
const { OUT_DIR, KIT_FORMAT } = require('./config');
const designs = require('./pages');
const campanhas = require('./campanhas');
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
const campanha = arg('campanha');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  let alvo = designs;
  if (campanha) {
    alvo = campanhas.filter((d) => d.id === campanha);
    if (!alvo.length) throw new Error(`campanha não encontrada: ${campanha} (há: ${campanhas.map((d) => d.id).join(', ')})`);
    fs.mkdirSync(path.join(OUT_DIR, 'campanhas'), { recursive: true });
  }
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
      const nome = so ? `teste-${d.id}-${d.pages[0].id}.${ext}` : campanha ? `campanhas/${d.id}.${ext}` : `${d.id}.${ext}`;
      const out = path.join(OUT_DIR, nome);
      await (ext === 'pptx' ? exportPptx : exportPdf)(d, layouts, fl, out);
      console.log(`✓ ${path.relative(process.cwd(), out)} (${d.pages.length} pág.)`);
    }
  }
})().catch((e) => { console.error(e); process.exit(1); });
