// Exporta PNGs, ícones e arquivos antigos a partir dos SVGs. Uso: node scripts/marca/export-png.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { ROOT, MARCA_DIR, ALL_SVGS, PNG_SIZES } = require('./config');

const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };

function render(name, width) {
  const buf = fs.readFileSync(path.join(MARCA_DIR, `${name}.svg`));
  const vw = +/viewBox="0 0 ([\d.]+) /.exec(buf.toString())[1];
  const density = Math.ceil(((72 * width) / vw) * 1.5);
  return sharp(buf, { density }).resize({ width });
}

// Selo colorido de `w` px centralizado numa tela w×h (mantém as dimensões dos arquivos antigos).
async function legado(rel, w, h, formato) {
  const fundo = formato === 'jpg' ? { r: 0, g: 0, b: 0, alpha: 1 } : TRANSPARENTE;
  const selo = await render('kf-selo-colorido', w).png().toBuffer();
  let img = sharp(selo).extend({ top: Math.floor((h - w) / 2), bottom: Math.ceil((h - w) / 2), left: 0, right: 0, background: fundo });
  if (formato === 'jpg') img = img.flatten({ background: '#000000' }).jpeg({ quality: 90 });
  else if (formato === 'webp') img = img.webp({ quality: 90 });
  else img = img.png();
  await img.toFile(path.join(ROOT, rel));
  console.log('✓', rel);
}

(async () => {
  const outDir = path.join(MARCA_DIR, 'png');
  fs.mkdirSync(outDir, { recursive: true });
  for (const n of ALL_SVGS) {
    for (const s of PNG_SIZES) await render(n, s).png().toFile(path.join(outDir, `${n}-${s}.png`));
  }
  await render('kf-selo-colorido', 1080).png().toFile(path.join(outDir, 'kf-selo-colorido-perfil-1080.png'));
  console.log(`✓ ${ALL_SVGS.length * PNG_SIZES.length + 1} PNGs em assets/marca/png`);

  await render('kf-k-branco-sobre-laranja', 512).png().toFile(path.join(ROOT, 'favicon.png'));
  await render('kf-k-branco-sobre-laranja', 180).png().toFile(path.join(ROOT, 'apple-touch-icon.png'));
  fs.copyFileSync(path.join(MARCA_DIR, 'kf-k-branco-sobre-laranja.svg'), path.join(ROOT, 'favicon.svg'));
  console.log('✓ favicon.png, apple-touch-icon.png, favicon.svg');

  await legado('assets/img/KarinaFranzin80.webp', 80, 84, 'webp');
  await legado('assets/img/logoKarinaFranzin.png', 350, 368, 'png');
  await legado('assets/img/logo.jpg', 1080, 1136, 'jpg');

  const mfPath = path.join(ROOT, 'site.webmanifest');
  const mf = JSON.parse(fs.readFileSync(mfPath, 'utf8'));
  mf.name = 'Karina Franzin - Assessoria de Corrida';
  fs.writeFileSync(mfPath, `${JSON.stringify(mf, null, 4)}\n`);
  console.log('✓ site.webmanifest');
})().catch((e) => { console.error(e); process.exit(1); });
