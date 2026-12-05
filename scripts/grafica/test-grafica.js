// Teste da etapa 3 (tenda e wind banner). Uso: node scripts/grafica/test-grafica.js [--so=modelo|arquivos]
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { CM, SANGRIA, MARCA, SEGURO, CORES, REGISTRO, MEDIDAS, OUT_DIR } = require('./config');
const { buildPecas, bbox } = require('./pecas');
const { dentro } = require('./geometria');

const so = (process.argv.find((a) => a.startsWith('--so=')) || '').slice(5);
const falhas = [];
const ok = (cond, msg) => { if (!cond) falhas.push(msg); };

function modelo() {
  const pecas = buildPecas();
  const esperado = {
    agua: ['tenda-teto.pdf', 4, 'laranja', MEDIDAS.agua.base, MEDIDAS.agua.altura],
    testeira: ['tenda-testeira.pdf', 4, 'preto', MEDIDAS.testeira.w, MEDIDAS.testeira.h],
    parede: ['tenda-parede-fundo.pdf', 1, 'preto', MEDIDAS.parede.w, MEDIDAS.parede.h],
    pena: ['wind-banner-pena.pdf', 1, 'laranja', MEDIDAS.pena.w, MEDIDAS.pena.h],
  };
  ok(pecas.length === 4, `4 peças (veio ${pecas.length})`);
  for (const p of pecas) {
    const e = esperado[p.id];
    ok(e, `peça inesperada ${p.id}`);
    if (!e) continue;
    ok(p.arquivo === e[0], `${p.id}: arquivo ${p.arquivo}`);
    ok(p.qtd === e[1], `${p.id}: quantidade ${p.qtd}`);
    ok(p.fundo === e[2], `${p.id}: fundo ${p.fundo}`);
    ok(p.w === e[3] && p.h === e[4], `${p.id}: medida ${p.w}×${p.h}`);
    for (const el of p.els) ok(CORES[el.cor], `${p.id}: cor fora da paleta ${el.cor}`);
    const ks = p.els.filter((el) => el.tipo === 'k').length;
    ok(ks <= 1, `${p.id}: ${ks} Ks na mesma peça`);
    for (const el of p.els) {
      if (el.tipo === 'faixa' || el.grafismo) continue;
      const b = bbox(el);
      const cantos = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]];
      ok(cantos.every((c) => dentro(c, p.seguro)), `${p.id}: ${el.tipo} ${el.fonte || ''} fora da área segura ${JSON.stringify(b)}`);
    }
  }
  const P = Object.fromEntries(pecas.map((p) => [p.id, p]));
  const nk = (id) => P[id].els.filter((el) => el.tipo === 'k').length;
  ok(nk('parede') === 1 && nk('pena') === 1 && nk('agua') === 0 && nk('testeira') === 0, 'Ks: parede 1, pena 1, água 0, testeira 0');
  const textos = (id) => P[id].els.filter((el) => el.tipo === 'texto').map((el) => el.fonte).join(',');
  ok(textos('testeira') === 'nome', 'testeira só com o nome');
  ok(textos('parede') === 'nome,descritor', 'parede com nome e descritor');
  ok(textos('pena') === 'nome' && P.pena.els.find((el) => el.tipo === 'texto').rot === -90, 'pena com o nome na vertical');
  ok(textos('agua') === '', 'água do teto sem texto');
  const mastro = MEDIDAS.pena.mastro + SEGURO;
  ok(P.pena.els.every((el) => el.tipo === 'faixa' || bbox(el).x >= mastro), 'pena: nada na faixa do mastro');
  ok(P.parede.els.find((el) => el.tipo === 'k').grafismo === true, 'parede: K gigante marcado como grafismo');
  ok(P.agua.contorno && P.pena.contorno && !P.testeira.contorno && !P.parede.contorno, 'contorno de corte só na água e no wind banner');
}

const permitidas = [...Object.values(CORES).map((c) => c.cmyk), REGISTRO].map((c) => c.join(','));

async function arquivos() {
  const pecas = buildPecas();
  for (const nome of [...pecas.map((p) => p.arquivo), 'LEIA-ME-GRAFICA.pdf', 'previa.png']) {
    ok(fs.existsSync(path.join(OUT_DIR, nome)), `falta ${nome}`);
  }
  for (const p of pecas) {
    const file = path.join(OUT_DIR, p.arquivo);
    if (!fs.existsSync(file)) continue;
    const pdf = fs.readFileSync(file, 'latin1');
    const mb = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    const W = (p.w + 2 * (SANGRIA + MARCA)) * CM;
    const H = (p.h + 2 * (SANGRIA + MARCA)) * CM;
    ok(mb && Math.abs(+mb[1] - W) < 0.5 && Math.abs(+mb[2] - H) < 0.5,
      `${p.arquivo}: página ${mb ? mb.slice(1).join('×') : '?'} pt, esperado ${W.toFixed(1)}×${H.toFixed(1)}`);
    const usadas = new Set([...pdf.matchAll(/\/DeviceCMYK (?:cs|CS)\s+([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) (?:scn|SCN)\b/g)]
      .map((m) => m.slice(1, 5).map((v) => Math.round(+v * 100)).join(',')));
    ok(usadas.size > 0, `${p.arquivo}: nenhuma cor CMYK encontrada`);
    for (const u of usadas) ok(permitidas.includes(u), `${p.arquivo}: cor fora da tabela ${u}`);
    ok(!/\/DeviceRGB (cs|CS)\b|[\d.]+ [\d.]+ [\d.]+ (rg|RG)\b/.test(pdf),`${p.arquivo}: usa cor RGB`);
    ok(!pdf.includes('/Font'), `${p.arquivo}: tem fonte (o texto deveria estar em curvas)`);
    ok(pdf.includes('/CutContour') === !!p.contorno, `${p.arquivo}: contorno de corte ${p.contorno ? 'faltando' : 'sobrando'}`);
  }
  const prev = path.join(OUT_DIR, 'previa.png');
  if (fs.existsSync(prev)) {
    const m = await sharp(prev).metadata();
    ok(m.width > 1000 && m.height > 1000, `previa.png pequena (${m.width}×${m.height})`);
  }
}

(async () => {
  for (const [nome, fn] of Object.entries({ modelo, arquivos })) {
    if (so && so !== nome) continue;
    const antes = falhas.length;
    await fn();
    console.log(`${falhas.length === antes ? '✓' : '✗'} ${nome}`);
  }
  if (falhas.length) {
    falhas.forEach((m) => console.log(`  - ${m}`));
    process.exit(1);
  }
})();
