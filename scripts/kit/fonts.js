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
