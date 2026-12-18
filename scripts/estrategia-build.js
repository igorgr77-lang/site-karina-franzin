/**
 * Build da seção Estratégia de Prova (chamado pelo build-blog.js).
 *
 * Para cada pasta em percursos/<corrida>/ que tenha um estrategia.config.json com o
 * bloco "pagina", gera o index.html a partir do template único assets/corrida.template.html,
 * usando o config e o course-data.js da pasta. Também gera os cards da página raiz, a lista
 * de corridas para o Google (JSON-LD) e a imagem de prévia de link (banner-og.jpg).
 *
 * Quase tudo é calculado a partir do percurso (desnível, altitudes, maior subida, topo, metas
 * rápidas, número de trechos...). Os textos do config só são usados quando preenchidos; vazio
 * significa "use o texto automático".
 *
 * Pastas antigas que ainda tenham index.template.html e não tenham "pagina" no config continuam
 * sendo compiladas do jeito antigo.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SITE = "https://karinafranzin.com.br";
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// ---------- formatação ----------
const fmt = (v, d = 1) => Number(v).toFixed(d).replace(".", ",");
const fmtSigned = (v, d = 1) => (v >= 0 ? "+" : "") + fmt(v, d);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function fmtDuration(sec) {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}
function fmtPace(secPerKm) {
  const s = Math.round(secPerKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
// Rótulo curto dos botões de meta rápida: 22:00, 27:30, 1h00, 1h05
function presetLabel(sec) {
  if (sec < 3600) return fmtDuration(sec);
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return `${h}h${String(m).padStart(2, "0")}`;
}
// Data da prova no formato AAAA-MM-DD (o modelo do config vem com "AAAA-MM-DD" para preencher)
function validDate(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : null;
}

// ---------- leitura dos dados da corrida ----------
function loadCourseData(dir) {
  const file = path.join(dir, "course-data.js");
  if (!fs.existsSync(file)) throw new Error(`course-data.js não encontrado em ${dir}. Rode: node scripts/gerar-course-data.js ${path.relative(process.cwd(), dir)}`);
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx);
  return ctx.window.COURSE_DATA;
}

/** Calcula tudo que dá para tirar do percurso, na escala da distância oficial. */
function analyze(data) {
  const race = data.race || {};
  const t = data.cleanTrack;
  const cleanM = t[t.length - 1].dist;
  const rawM = data.rawTrack[data.rawTrack.length - 1].dist;
  const officialM = race.officialDistanceM || Math.round(cleanM / 1000) * 1000;
  const sc = officialM / cleanM;
  let gain = 0;
  let loss = 0;
  t.forEach((p) => { if (p.de > 0) gain += p.de; else loss -= p.de; });
  const eles = t.map((p) => p.ele);
  const minEle = Math.min(...eles);
  const maxEle = Math.max(...eles);
  const top = t.find((p) => p.ele === maxEle);
  const valley = t.find((p) => p.ele === minEle);

  const segs = data.segmentDefinitions.map((s) => {
    let a = t.findIndex((p) => p.origIdx >= s.startOrigIdx);
    let b = t.findIndex((p) => p.origIdx >= s.endOrigIdx);
    if (a < 0) a = 0;
    if (b < 0) b = t.length - 1;
    let g = 0;
    let l = 0;
    t.slice(a + 1, b + 1).forEach((p) => { if (p.de > 0) g += p.de; else l -= p.de; });
    return { ...s, a, b, distM: t[b].dist - t[a].dist, netEle: t[b].ele - t[a].ele, kmIni: (t[a].dist * sc) / 1000, kmFim: (t[b].dist * sc) / 1000, gain: g, loss: l, net: t[b].ele - t[a].ele };
  });
  const segOf = (p) => segs.find((s) => p.dist * sc / 1000 >= s.kmIni - 1e-9 && p.dist * sc / 1000 <= s.kmFim + 1e-9) || segs[segs.length - 1];
  const climbs = segs.filter((s) => s.type === "climb" || s.type === "uphill");
  const downs = segs.filter((s) => s.type === "downhill");
  const biggest = climbs.slice().sort((x, y) => y.gain - x.gain)[0];
  return { race, cleanM, rawM, officialM, sc, gain, loss, minEle, maxEle, top, valley, segs, segOf, climbs, downs, biggest };
}

// ---------- valores de cada marcador do template ----------
function buildValues(slug, dir, config, data, a, imagens = {}, ruas = []) {
  const p = config.pagina || {};
  const race = a.race;
  const nome = p.nome || (config.metadata && config.metadata.name) || slug;
  const nomeCurto = p.nomeCurto || nome;
  const km = a.officialM / 1000;
  const kmLabel = Number.isInteger(km) ? String(km) : fmt(km, 1);
  const target = race.defaultTargetSeconds || Math.round((km * 300) / 60) * 60;
  const nSeg = a.segs.length;
  const city = (p.cidade || (data.metadata && data.metadata.city) || "").replace(" - ", " – ");
  const cityShort = city.split(/ [–-] /)[0].trim();
  const year = String(validDate(race.date) || "").slice(0, 4);
  // Prova já aconteceu? (data do build no fuso de Brasília; ESTRATEGIA_HOJE=AAAA-MM-DD simula outra data)
  const hoje = process.env.ESTRATEGIA_HOJE || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const jaFoi = Boolean(validDate(race.date)) && hoje > validDate(race.date);
  const comCidade = cityShort && !nome.toLowerCase().includes(cityShort.toLowerCase()) ? ` ${cityShort}` : "";
  const nomeBusca = `${nome}${comCidade}${year ? ` ${year}` : ""}`;   // ex.: "Corrida Passo a Passo 10K Novo Horizonte 2026"
  const temKmNoNome = /\b\d+\s?k(m)?\b/i.test(nome);

  // Metas rápidas: config ou paces de referência de 3:40 a 7:30/km, arredondados a 30s
  const presetSecs = Array.isArray(p.metasRapidas) && p.metasRapidas.length
    ? p.metasRapidas
    : [220, 250, 275, 300, 330, 360, 400, 450].map((pace) => Math.round((pace * km) / 30) * 30);
  const metas = presetSecs.map((sec) =>
    `              <button type="button" class="preset-btn${sec === target ? " active" : ""}" data-seconds="${sec}">${presetLabel(sec)}</button>`).join("\n");

  const big = a.biggest;
  const kmRange = (s) => `Km ${fmt(s.kmIni)} a ${fmt(s.kmFim)}`;
  const destaques = Array.isArray(p.destaques) && p.destaques.length === 2 ? p.destaques : [
    big ? { rotulo: "Maior Subida", valor: `${kmRange(big)} (+${fmt(big.gain)}m)` } : { rotulo: "Maior Subida", valor: "—" },
    { rotulo: "Ponto Mais Alto", valor: `Km ${fmt((a.top.dist * a.sc) / 1000)} (${fmt(a.maxEle)}m)` }
  ];
  const dPorKm = a.gain / km;
  const diagStatus = p.diagStatus || (dPorKm < 6 ? "Percurso Plano · Rápido" : dPorKm < 14 ? "Percurso Ondulado · Moderado" : "Percurso Ondulado · Exigente");
  const share = big ? Math.round((big.gain / a.gain) * 100) : 0;
  const autoPagina = require("./estrategia-textos.js").escreverPagina(a.segs, { track: data.cleanTrack, officialM: a.officialM, cleanM: a.cleanM }, nomeCurto);
  const intro = p.intro || autoPagina.intro || (big
    ? `Olhar só para o pace médio faz o corredor sair rápido demais e travar na <strong>maior subida (${kmRange(big)})</strong>, que concentra ${share}% de todo o desnível da prova. Siga o ritmo de cada segmento abaixo:`
    : "Siga o ritmo de cada segmento abaixo para manter o esforço constante do início ao fim:");
  const recomendacao = p.recomendacao || autoPagina.recomendacao || (big
    ? `O trecho mais exigente é o <strong>Segmento ${big.id} (${kmRange(big)})</strong>, com <strong>+${fmt(big.gain)}m</strong> de subida (${share}% do desnível da prova). Correr esse trecho mais lento que seu pace médio não é "quebrar": é o que mantém o esforço abaixo do limiar e deixa perna para acelerar nas descidas!`
    : "Mantenha o esforço constante: segure um pouco nas subidas e solte nas descidas.");

  const minFaixa = Math.min(a.cleanM, a.officialM) / 1000 * 0.99;
  const maxFaixa = Math.max(a.cleanM, a.officialM) / 1000 * 1.03;
  const faixa = p.faixaRelogio || `${fmt(minFaixa)} e ${fmt(maxFaixa)}`;

  const gpxLimpo = fs.readdirSync(dir).find((f) => /_LIMPO\.gpx$/i.test(f)) || "";
  const ogFile = fs.existsSync(path.join(dir, "banner-og.jpg")) ? `${SITE}/percursos/${slug}/banner-og.jpg` : `${SITE}/assets/img/karina-hero.jpg`;

  const sumGain = (list) => list.reduce((x, s) => x + s.gain, 0);
  const sumLoss = (list) => list.reduce((x, s) => x + s.loss, 0);
  const ids = (list) => list.map((s) => `Seg ${s.id}`).join(", ").replace(/, ([^,]*)$/, " e $1");
  const topSeg = a.segOf(a.top);
  const valleySeg = a.segOf(a.valley);
  const h = Math.floor(target / 3600);
  const m = Math.floor((target % 3600) / 60);
  const s = target % 60;

  const v = {
    SLUG: slug,
    GA: race.gaCategory || slug.replace(/-/g, "_"),
    SEO_TITULO: p.seoTitulo || `Percurso ${nomeBusca}${temKmNoNome ? "" : ` (${kmLabel} km)`}: mapa, altimetria e GPX`,
    SEO_DESCRICAO: p.seoDescricao || `Veja o percurso da ${nome}${comCidade ? ` em${comCidade}` : ""}: mapa, altimetria, subidas e descidas km a km e GPX para o relógio. Com estratégia de pace grátis.`,
    NOME_BREADCRUMB: `Percurso ${nomeBusca}`,
    NOME_APP: `Estratégia de Prova ${nome}`,
    SCHEMA_DESCRICAO: p.descricaoSchema || `Calculadora de pace por segmento de subida e descida e parciais km a km para a ${nome}${city ? `, em ${city}` : ""}.`,
    OG_TITULO: p.ogTitulo || `Percurso ${nomeBusca}: mapa, altimetria e GPX`,
    OG_DESCRICAO: p.ogDescricao || `Mapa, altimetria e as subidas e descidas dos ${kmLabel} km, com GPX para o relógio e estratégia de pace grátis.`,
    OG_IMAGEM: ogFile,
    OG_ALT: p.ogAlt || `Banner da ${nome}`,
    META_TEMPO: fmtDuration(target),
    META_H: String(h),
    META_MIN: String(m).padStart(2, "0"),
    META_SEG: String(s).padStart(2, "0"),
    PACE_META: fmtPace(target / km),
    N_SEG: String(nSeg),
    N_KM: String(Math.round(km)),
    H1: `Percurso da ${nomeBusca}`,
    SUBTITULO: p.subtitulo || `${p.subtituloPrefixo ? `${p.subtituloPrefixo} ` : ""}Veja o percurso completo com mapa, altimetria e os <strong>${nSeg} trechos de subida e descida</strong>. Digite seu tempo alvo e receba o pace de cada trecho, as parciais km a km e o GPX para o relógio.`,
    DIAG_STATUS: diagStatus,
    ALT_MIN_MAX: `${fmt(a.minEle)}m / ${fmt(a.maxEle)}m`,
    D_MAIS: `+${fmt(a.gain)} m`,
    DESTAQUE1_ROTULO: destaques[0].rotulo,
    DESTAQUE1_VALOR: destaques[0].valor,
    DESTAQUE2_ROTULO: destaques[1].rotulo,
    DESTAQUE2_VALOR: destaques[1].valor,
    MAX_HORAS: String(race.maxHours || 4),
    METAS_RAPIDAS: metas,
    CONSERVADORA_KM: fmt((0.39 * a.officialM) / 1000),
    OPCAO_OFICIAL: `${fmt(km, 2)} km Oficial (Proporcionalizado para ${kmLabel}K)`,
    OPCAO_LIMPO: `${fmt(a.cleanM / 1000, 2)} km Percurso Real Limpo (${p.rotuloLimpo || "Altitude suavizada"})`,
    OPCAO_BRUTO: `${fmt(a.rawM / 1000, 2)} km Arquivo GPX Bruto Original${p.rotuloBruto ? ` (${p.rotuloBruto})` : ""}`,
    DICA_DISTANCIA: (race.distanceHints && race.distanceHints.official) || `Escala os ${nSeg} segmentos para ${a.officialM.toLocaleString("pt-BR")}m exatos.`,
    KPI_SUBIDA_INFO: a.climbs.length ? `${ids(a.climbs)} (+${fmt(sumGain(a.climbs))}m)` : "—",
    KPI_DESCIDA_INFO: a.downs.length ? `${ids(a.downs)} (-${fmt(sumLoss(a.downs))}m)` : "—",
    PASSAGEM_KM: fmt((race.halfwayDistM || a.officialM / 2) / 1000),
    LEGENDA_TOPO: `Topo: ${fmt(a.maxEle)}m (Seg ${topSeg.id})`,
    LEGENDA_VALE: `Vale: ${fmt(a.minEle)}m (Seg ${valleySeg.id})`,
    INTRO: intro,
    NOME_PULSEIRA: (p.nomePulseira || nomeCurto).toUpperCase(),
    GPX_LIMPO: gpxLimpo,
    DIST_LIMPA: fmt(a.cleanM / 1000, 2),
    DIST_OFICIAL: kmLabel,
    // GPX mais curto que a distância oficial (ex.: traçado de outra edição): a pergunta muda de sentido
    RELOGIO_PERGUNTA: `Por que o relógio pode marcar ${a.cleanM < a.officialM - 50 ? "menos" : "mais"} que ${kmLabel} km?`,
    FAIXA_RELOGIO: faixa,
    RECOMENDACAO: recomendacao,
    // CTA: a página nasce poucos dias antes da prova, então não dá tempo de "se preparar para ela".
    // Antes da prova o convite é para a próxima prova; depois, para a próxima meta.
    // pagina.ctaTitulo / pagina.ctaTexto no config substituem o padrão.
    CTA_TITULO: p.ctaTitulo || (jaFoi
      ? `Correu a ${nomeCurto}? Agora defina a sua próxima meta.`
      : `A ${nomeCurto} é só o começo. Qual é a sua próxima prova?`),
    CTA_TEXTO: p.ctaTexto || (jaFoi
      ? "Use o resultado desta prova como ponto de partida. Para chegar mais forte na próxima, faça um treinamento personalizado e acompanhamento individual com a atleta e treinadora Karina Franzin."
      : "A estratégia desta página te ajuda no dia da prova. Para chegar mais forte nas próximas, faça um treinamento personalizado e acompanhamento individual com a atleta e treinadora Karina Franzin."),
    // Chamada da Lista VIP do Presencial Iniciante (mesmo layout da home e do blog), só nas provas
    // com pagina.vipIniciante: true no config
    VIP_INICIANTE: p.vipIniciante ? `  <aside class="race-vip" aria-label="Lista VIP da turma presencial de iniciantes">
    <div class="race-vip-media">
      <img src="/assets/img/presencial-iniciante/treino-grupo-votuporanga.webp" alt="Karina Franzin com a turma de corrida em um treino noturno em Votuporanga" width="800" height="798" loading="lazy" decoding="async">
    </div>
    <div class="race-vip-body">
      <span class="race-vip-tag">Lista VIP · Vagas limitadas</span>
      <h2>Corrida para Iniciantes em Votuporanga</h2>
      <p>Treino presencial com a Karina toda segunda às 18h30, do zero e no seu ritmo. A turma começa em <strong>11/01/2027</strong>: entre na Lista VIP e seja avisado antes de abrir as vagas.</p>
      <a href="/corrida-iniciante-votuporanga/?utm_source=percursos&amp;utm_medium=percurso_vip&amp;utm_campaign=${slug}#lista-vip" class="btn-cta-primary race-vip-btn" data-gtag-event="click_lista_vip_percurso" data-gtag-category="${race.gaCategory || slug.replace(/-/g, "_")}">Quero entrar na Lista VIP</a>
    </div>
  </aside>` : "",
    // Banner de um evento ligado à prova (ex.: treinão no percurso), só até o fim do evento.
    // Sai no próximo build depois da data e some no navegador assim que passa o horário de fim.
    BANNER_EVENTO: (() => {
      const b = p.bannerEvento;
      if (!b || !b.url || !b.fim || hoje > b.fim.slice(0, 10)) return "";
      const sep = b.url.includes("?") ? "&amp;" : "?";
      const href = `${b.url}${sep}utm_source=percursos&amp;utm_medium=percurso_evento&amp;utm_campaign=${slug}`;
      return `  <aside class="race-vip race-evento" aria-label="${esc(b.titulo)}" data-fim="${esc(b.fim)}">
    <div class="race-vip-media">
      <img src="${esc(b.imagem)}"${b.srcset ? ` srcset="${esc(b.srcset)}" sizes="(max-width: 700px) 100vw, 400px"` : ""} alt="${esc(b.alt || b.titulo)}" width="${b.largura || 1200}" height="${b.altura || 675}" loading="lazy" decoding="async">
    </div>
    <div class="race-vip-body">
      <span class="race-vip-tag">${esc(b.tag || "Evento gratuito")}</span>
      <h2>${esc(b.titulo)}</h2>
      <p>${b.texto}</p>
      <a href="${href}" class="btn-cta-primary race-vip-btn" data-gtag-event="click_evento_percurso" data-gtag-category="${race.gaCategory || slug.replace(/-/g, "_")}">${esc(b.botao || "Ver detalhes")}</a>
    </div>
  </aside>
  <script>(function(){var e=document.querySelector(".race-evento");if(e&&Date.now()>Date.parse(e.dataset.fim))e.remove();})();</script>`;
    })(),
    WA_TEXTO: encodeURIComponent(`Olá, Karina! Vi a página do percurso da ${p.nomeWhatsapp || nome} e quero treinar para as minhas próximas provas.`)
  };
  const extra = require("./estrategia-percurso.js").percursoHtml({ slug, nome, nomeCurto, nomeBusca, city, cityShort, year, km, kmLabel, gpxLimpo, faixa, analysis: a, data, imagens, ruas, segRuas: (config.segmentos || []).map((s) => s.ruas), segKmTexto: (config.segmentos || []).map((s) => s.kmTexto), textos: (config.pagina || {}).percurso, evento: config.evento, ogImagem: ogFile, date: validDate(race.date) });
  v.SECAO_PERCURSO = extra.secao;
  v.SECAO_FAQ = extra.faq;
  v.FAQ_JSONLD = extra.jsonld;
  // Campos de texto puro vão escapados; os de HTML pronto ficam como estão
  const html = new Set(["SUBTITULO", "INTRO", "RECOMENDACAO", "METAS_RAPIDAS", "WA_TEXTO", "OG_IMAGEM", "SECAO_PERCURSO", "SECAO_FAQ", "FAQ_JSONLD", "VIP_INICIANTE", "BANNER_EVENTO", "OUTRAS_DISTANCIAS"]);
  for (const k of Object.keys(v)) if (!html.has(k)) v[k] = esc(v[k]);
  return { values: v, nome, city, km, kmLabel, target };
}

function fill(template, values) {
  const out = template.replace(/\{\{([A-Z0-9_]+)\}\}/g, (m, k) => {
    if (!(k in values)) throw new Error(`Marcador sem valor no template: ${m}`);
    return values[k];
  });
  return out.replace(/<!--\s*TEMPLATE ÚNICO[\s\S]*?-->\n/, "");
}

// ---------- imagem de prévia (WhatsApp/Instagram) ----------
async function ensureOgImage(dir) {
  const src = path.join(dir, "banner.webp");
  const out = path.join(dir, "banner-og.jpg");
  if (!fs.existsSync(src)) return false;
  if (fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) return true;
  let sharp;
  try { sharp = require("sharp"); } catch (e) { console.warn("   ⚠️ sharp não instalado: banner-og.jpg não foi gerado (rode npm install)"); return fs.existsSync(out); }
  await sharp(src).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
  console.log(`   🖼️ Prévia de link gerada: ${path.relative(process.cwd(), out)}`);
  return true;
}

// ---------- card da página raiz ----------
function profileSvg(data, id) {
  const t = data.cleanTrack;
  const W = 300, H = 70;
  const maxD = t[t.length - 1].dist;
  const es = t.map((p) => p.ele);
  const mn = Math.min(...es), mx = Math.max(...es);
  const step = Math.ceil(t.length / 90);
  const pts = t.filter((_, i) => i % step === 0 || i === t.length - 1)
    .map((p) => [((p.dist / maxD) * W).toFixed(1), (H - 4 - ((p.ele - mn) / (mx - mn || 1)) * (H - 12)).toFixed(1)]);
  const d = pts.map((q, i) => (i ? "L" : "M") + q[0] + " " + q[1]).join(" ") + ` L${W} ${H} L0 ${H} Z`;
  return `<svg viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true" style="background:linear-gradient(135deg,#1a1a1a,#3a1a0a)">
              <defs><linearGradient id="hubGrad${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff6b35" stop-opacity="0.85" /><stop offset="100%" stop-color="#ff6b35" stop-opacity="0.08" /></linearGradient></defs>
              <path fill="url(#hubGrad${id})" stroke="#ff6b35" stroke-width="1.5" d="${d}" />
            </svg>`;
}

function renderCard(r, realizada = false) {
  const p = r.config.pagina.card || {};
  const date = validDate(r.data.race.date);
  let dateHtml = "";
  if (date) {
    const [y, m, d] = date.split("-");
    const wd = WEEKDAYS[new Date(Number(y), Number(m) - 1, Number(d)).getDay()];
    dateHtml = `\n              <span class="hub-card-date"><time datetime="${date}">${wd} · ${d}/${m}/${y}</time></span>`
      + (realizada ? `\n              <span class="hub-card-done">Prova realizada</span>` : "");
  }
  const has = (f) => fs.existsSync(path.join(r.dir, f));
  // card.webp (arte só do card) tem prioridade; senão o card usa o banner.webp, que também vira a prévia de link
  const b = has("card.webp") ? "card" : "banner";
  const img = has(`${b}.webp`)
    ? `<img src="/percursos/${r.slug}/${has(`${b}-1024w.webp`) ? `${b}-1024w.webp` : `${b}.webp`}"
                 srcset="${[has(`${b}-640w.webp`) && `/percursos/${r.slug}/${b}-640w.webp 640w`, has(`${b}-1024w.webp`) && `/percursos/${r.slug}/${b}-1024w.webp 1024w`, `/percursos/${r.slug}/${b}.webp 1731w`].filter(Boolean).join(", ")}"
                 sizes="(max-width: 768px) 100vw, 380px"
                 width="1024" height="538" alt="${esc(p.alt || `Banner da ${r.nome}`)}" decoding="async">`
    : profileSvg(r.data, r.slug.replace(/[^a-z0-9]/gi, ""));
  const tag = p.tag || r.values.DIAG_STATUS.replace(/^Percurso /, "").split(" · ")[0];
  return `        <a href="/percursos/${r.slug}/" class="hub-card${realizada ? " hub-card-past" : ""}" data-gtag-event="estrategia_abrir_corrida" data-gtag-category="${r.values.GA}">
          <div class="hub-card-profile">
            ${img}
          </div>
          <div class="hub-card-body">
            <div class="hub-card-meta">
              <span class="hub-card-distance">${esc(p.distancia || `${r.kmLabel}K`)}</span>${dateHtml}
            </div>
            <span class="hub-card-city">${esc(p.cidade || r.city)}</span>
            <h3 class="hub-card-title">${esc(p.titulo || r.nome)}</h3>
            <p class="hub-card-desc">${esc(p.descricao || `Estratégia de pace para os ${r.kmLabel} km, com ${r.values.N_SEG} trechos de subida e descida.`)}</p>
            <div class="hub-card-stats">
              <span><strong>+${Math.round(r.analysis.gain)} m</strong> D+</span>
              <span><strong>${r.values.N_SEG}</strong> segmentos</span>
              <span><strong>${esc(tag)}</strong></span>
            </div>
            <span class="hub-card-btn">Ver percurso e estratégia →</span>
          </div>
        </a>
`;
}

// Provas com várias distâncias (pagina.grupo igual nos configs): no hub viram um card só, com um
// botão para cada distância. O texto do card vem de pagina.grupoCard de qualquer uma delas.
const kmDe = (r) => r.data.race.officialDistanceM || 0;
function renderGroupCard(list, realizada = false) {
  const ordem = [...list].sort((a, b) => kmDe(a) - kmDe(b));
  const g = (ordem.find((r) => r.config.pagina.grupoCard) || ordem[0]).config.pagina.grupoCard || {};
  const capa = ordem.find((r) => fs.existsSync(path.join(r.dir, "card.webp")) || fs.existsSync(path.join(r.dir, "banner.webp"))) || ordem[ordem.length - 1];
  const html = renderCard(capa, realizada);
  const cardP = capa.config.pagina.card || {};
  const botoes = ordem.map((r) => `<a href="/percursos/${r.slug}/" class="hub-dist-btn" data-gtag-event="estrategia_abrir_corrida" data-gtag-category="${r.values.GA}">${esc((r.config.pagina.card || {}).distancia || `${r.kmLabel}K`)}</a>`).join("");
  const ganhos = ordem.map((r) => Math.round(r.analysis.gain));
  return html
    .replace(/^(\s*)<a href="[^"]*" class="hub-card([^"]*)"[^>]*>/, `$1<div class="hub-card hub-card-group$2">`)
    .replace(/<\/a>\n$/, "</div>\n")
    .replace(/<span class="hub-card-distance">[^<]*<\/span>/, `<span class="hub-card-distance">${ordem.length} distâncias</span>`)
    // O card inteiro abre a menor distância (link esticado sobre o card); os botões de distância ficam por cima
    .replace(/<h3 class="hub-card-title">[^<]*<\/h3>/, `<h3 class="hub-card-title"><a href="/percursos/${ordem[0].slug}/" class="hub-card-link" data-gtag-event="estrategia_abrir_corrida" data-gtag-category="${ordem[0].values.GA}">${esc(g.titulo || cardP.titulo || capa.nome)}</a></h3>`)
    .replace(/<p class="hub-card-desc">[^<]*<\/p>/, `<p class="hub-card-desc">${esc(g.descricao || cardP.descricao || "")}</p>`)
    .replace(/<div class="hub-card-stats">[\s\S]*?<\/div>/, `<div class="hub-card-stats">
              <span><strong>+${Math.min(...ganhos)} a +${Math.max(...ganhos)} m</strong> D+</span>
            </div>`)
    .replace(/<span class="hub-card-btn">[^<]*<\/span>/, `<span class="hub-dist-label">Escolha a distância:</span>
            <div class="hub-dist-btns">${botoes}</div>`);
}
// Junta as provas do mesmo grupo na posição da primeira delas
function cardsDoHub(lista, realizada = false) {
  const feitos = new Set();
  return lista.map((r) => {
    const grupo = r.config.pagina.grupo;
    if (!grupo) return renderCard(r, realizada);
    if (feitos.has(grupo)) return "";
    feitos.add(grupo);
    return renderGroupCard(lista.filter((x) => x.config.pagina.grupo === grupo), realizada);
  }).filter(Boolean).join("\n").trimEnd();
}

// ---------- build ----------
async function buildEstrategia({ rootDir, compilePageComponents }) {
  const base = path.join(rootDir, "percursos");
  if (!fs.existsSync(base)) return;
  const templatePath = path.join(base, "assets", "corrida.template.html");
  const template = fs.existsSync(templatePath) ? fs.readFileSync(templatePath, "utf8") : null;
  // A versão (?v=) dos arquivos é preenchida pelo compilePageComponents do build-blog.js, no site todo.
  const races = [];

  // Distâncias de cada grupo (para o bloco "Outras distâncias desta prova" de cada página)
  const grupos = {};
  for (const slug of fs.readdirSync(base)) {
    const cp = path.join(base, slug, "estrategia.config.json");
    if (!fs.existsSync(cp)) continue;
    const c = JSON.parse(fs.readFileSync(cp, "utf8"));
    const g = c.pagina && c.pagina.grupo;
    if (g) (grupos[g] = grupos[g] || []).push({ slug, m: (c.race && c.race.officialDistanceM) || 0, rotulo: (c.pagina.card && c.pagina.card.distancia) || slug, nome: c.pagina.nome || slug });
  }
  Object.values(grupos).forEach((l) => l.sort((a, b) => a.m - b.m));

  for (const slug of fs.readdirSync(base).sort()) {
    const dir = path.join(base, slug);
    if (slug === "assets" || !fs.statSync(dir).isDirectory()) continue;
    const configPath = path.join(dir, "estrategia.config.json");
    const config = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, "utf8")) : null;

    if (config && config.pagina && template) {
      const data = loadCourseData(dir);
      await ensureOgImage(dir);
      const analysis = analyze(data);
      const nomeImg = (config.pagina && config.pagina.nome) || (config.metadata && config.metadata.name) || slug;
      const imagens = await require("./estrategia-imagens.js").ensureRouteImages(dir, data, rootDir, `${nomeImg} ${String(validDate(data.race.date) || "").slice(0, 4)}`.trim());
      // nomes de rua do OpenStreetMap; config.pagina.ruasCorrecoes corrige grafias (ex.: "Estrêla" -> "Estrela")
      const correcoes = (config.pagina && config.pagina.ruasCorrecoes) || {};
      const ruas = (await require("./estrategia-ruas.js").ruasDoPercurso(dir, data).catch(() => []))
        .map((r) => ({ ...r, rua: correcoes[r.rua] || r.rua }));
      const built = buildValues(slug, dir, config, data, analysis, imagens, ruas);
      const irmas = grupos[config.pagina.grupo] || [];
      built.values.OUTRAS_DISTANCIAS = irmas.length > 1 ? `    <nav class="race-dists" aria-label="Distâncias desta prova">
      <span class="race-dists-label">Percurso de cada distância:</span>
      <div class="race-dists-btns">
${irmas.map((x) => x.slug === slug
    ? `        <span class="race-dist-btn is-current" aria-current="page">${esc(x.rotulo)}</span>`
    : `        <a href="/percursos/${x.slug}/" class="race-dist-btn" data-gtag-event="estrategia_outra_distancia" data-gtag-category="${esc(built.values.GA)}">${esc(x.rotulo)}</a>`).join("\n")}
      </div>
    </nav>` : "";
      const html = compilePageComponents(fill(template, built.values), false);
      fs.writeFileSync(path.join(dir, "index.html"), html, "utf8");
      if (!validDate(data.race.date)) console.warn(`   ⚠️ ${slug}: preencha race.date (AAAA-MM-DD) no estrategia.config.json para a data aparecer no card e o modo pós-prova funcionar`);
      races.push({ slug, dir, config, data, analysis, ...built });
      console.log(`   💾 Estratégia de prova gerada pelo config: percursos/${slug}/index.html`);
    } else if (fs.existsSync(path.join(dir, "index.template.html"))) {
      // jeito antigo: template próprio da pasta
      const html = compilePageComponents(fs.readFileSync(path.join(dir, "index.template.html"), "utf8"), false);
      fs.writeFileSync(path.join(dir, "index.html"), html, "utf8");
      console.log(`   💾 Estratégia de prova compilada (template próprio): percursos/${slug}/index.html`);
    }
  }

  // Página raiz: cards e lista para o Google em ordem de data
  const hubTemplatePath = path.join(base, "index.template.html");
  if (fs.existsSync(hubTemplatePath)) {
    // Próximas provas primeiro (a mais perto no topo). As que já aconteceram vão para uma seção
    // própria, da mais recente para a mais antiga. "Hoje" no fuso de Brasília (ESTRATEGIA_HOJE simula outra data).
    const hoje = process.env.ESTRATEGIA_HOJE || new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
    const dataDe = (r) => String(validDate(r.data.race.date) || "9999-99-99");
    races.sort((x, y) => dataDe(x).localeCompare(dataDe(y)));
    const proximas = races.filter((r) => dataDe(r) >= hoje);
    const realizadas = races.filter((r) => dataDe(r) < hoje).reverse();
    let hub = fs.readFileSync(hubTemplatePath, "utf8");
    hub = hub.replace("<!-- ESTRATEGIA_CARDS -->", cardsDoHub(proximas));
    hub = hub.replace("<!-- ESTRATEGIA_REALIZADAS -->", realizadas.length ? `    <section class="hub-past" aria-labelledby="hubPastTitle">
      <div class="hub-section-head">
        <h2 id="hubPastTitle">Provas que já aconteceram</h2>
        <p>O percurso e a estratégia continuam aqui para rever a prova ou se preparar para a próxima edição.</p>
      </div>
      <div class="hub-grid">
${cardsDoHub(realizadas, true)}
      </div>
    </section>` : "");
    // Percursos agrupados por cidade (ajuda nas buscas "percurso corrida <cidade>")
    const porCidade = {};
    races.forEach((r) => { const k = r.city || "Outras cidades"; (porCidade[k] = porCidade[k] || []).push(r); });
    const cidadesHtml = Object.keys(porCidade).sort((x, y) => x.localeCompare(y, "pt-BR")).map((cidade) => `      <div class="hub-city">
        <h3>Percursos de corrida em ${esc(cidade)}</h3>
        <ul>
${porCidade[cidade].map((r) => {
          const d = validDate(r.data.race.date);
          const quando = d ? ` · ${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : "";
          return `          <li><a href="/percursos/${r.slug}/">Percurso da ${esc(r.nome)}</a> <span>${esc(r.kmLabel)} km${quando}</span></li>`;
        }).join("\n")}
        </ul>
      </div>`).join("\n");
    hub = hub.replace("<!-- ESTRATEGIA_CIDADES -->", races.length ? `    <section class="hub-cities" aria-labelledby="hubCidadesTitulo">
      <h2 id="hubCidadesTitulo">Percursos por cidade</h2>
${cidadesHtml}
    </section>` : "");
    hub = hub.replace("<!-- ESTRATEGIA_ITEMLIST -->", [...proximas, ...realizadas].map((r, i) =>
      `{ "@type": "ListItem", "position": ${i + 1}, "name": "${esc(r.values.NOME_BREADCRUMB)}", "url": "${SITE}/percursos/${r.slug}/" }`).join(",\n      "));
    fs.writeFileSync(path.join(base, "index.html"), compilePageComponents(hub, false), "utf8");
    console.log(`💾 Página raiz da Estratégia de Prova gerada com ${races.length} corrida(s): percursos/index.html`);
  }
}

module.exports = { buildEstrategia, analyze, buildValues, loadCourseData };
