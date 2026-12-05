// Arquivos de fonte (para o PDF) e nomes de família (para o PowerPoint).
const path = require('path');
const { ROOT } = require('./config');

const FS = (pkg, file) => path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file);

const key = (r) => `${r.font}-${r.weight}-${r.italic ? 'i' : 'n'}`;
function fontFile(r) {
  const pkg = r.font === 'Inter' ? 'inter' : 'barlow-condensed';
  return FS(pkg, `${pkg}-latin-${r.weight}-${r.italic ? 'italic' : 'normal'}.woff`);
}
// No PowerPoint vai só o nome da família; o peso vai como negrito (600 e 800).
// No teste de importação, o Canva ignorou "Barlow Condensed ExtraBold" e leu só a família.
const fontFace = (r) => r.font;

module.exports = { key, fontFile, fontFace };
