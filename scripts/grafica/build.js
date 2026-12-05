// Gera os arquivos de gráfica em assets/marca/grafica/. Uso: npm run grafica
const fs = require('fs');
const path = require('path');
const { OUT_DIR } = require('./config');
const { buildPecas } = require('./pecas');
const { exportPeca, exportLeiaMe } = require('./pdf');
const { renderPrevia } = require('./svg');

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const pecas = buildPecas();
  for (const p of pecas) {
    await exportPeca(p, path.join(OUT_DIR, p.arquivo));
    console.log(`✓ ${p.arquivo}`);
  }
  await exportLeiaMe(pecas, path.join(OUT_DIR, 'LEIA-ME-GRAFICA.pdf'));
  console.log('✓ LEIA-ME-GRAFICA.pdf');
  await renderPrevia(pecas, path.join(OUT_DIR, 'previa.png'));
  console.log('✓ previa.png');
})().catch((e) => { console.error(e); process.exit(1); });
