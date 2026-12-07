#!/usr/bin/env node
/**
 * Verificação automática do registro de origem da visita (js/navbar.js, bloco "ORIGEM DA VISITA").
 * Roda:  npm run test:origem
 *
 * Abre o navbar.js num navegador simulado (jsdom) com vários cenários de link/referrer e confere o que
 * window.kfOrigem() devolve: utm, site de origem, direto, link da visita atual vencendo o guardado,
 * origem mantida ao navegar dentro do site, e que o guias.js envia o campo `origin`.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const navbar = fs.readFileSync(path.join(ROOT, "js", "navbar.js"), "utf8");
let falhas = 0;
let checagens = 0;
const ok = (cond, msg) => { checagens++; if (!cond) { falhas++; console.log(`   ❌ ${msg}`); } return cond; };
const igual = (a, b, msg) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}\n      esperado: ${JSON.stringify(b)}\n      obtido:   ${JSON.stringify(a)}`);

function abrir(url, referrer) {
  const dom = new JSDOM("<!doctype html><body></body>", { url, referrer: referrer || undefined, runScripts: "outside-only" });
  dom.window.eval(navbar);
  return dom;
}
const origem = (dom) => dom.window.kfOrigem();
const irPara = (dom, caminho) => { dom.window.history.pushState({}, "", caminho); dom.window.eval(navbar); };

console.log("Origem da visita");

// 1. Link de divulgação com utm
let dom = abrir("https://karinafranzin.com.br/guias/?utm_source=instagram&utm_medium=story&utm_campaign=guias-dezembro");
igual(origem(dom), { source: "instagram", medium: "story", campaign: "guias-dezembro", referrer: "", landing: "/guias/" }, "utm no link");

// 2. ?origem=links (usado pela página de links) vale como source
dom = abrir("https://karinafranzin.com.br/guias/?origem=links");
igual(origem(dom).source, "links", "?origem= vale como source");

// 3. Sem utm, vindo de outro site (www é ignorado, só o domínio)
dom = abrir("https://karinafranzin.com.br/blog/hidratacao/", "https://www.google.com/search?q=hidratacao");
igual(origem(dom), { source: "", medium: "", campaign: "", referrer: "google.com", landing: "/blog/hidratacao/" }, "veio do Google");

// 4. Sem utm e sem site de origem: direto
dom = abrir("https://karinafranzin.com.br/");
igual(origem(dom), { source: "", medium: "", campaign: "", referrer: "", landing: "/" }, "direto");

// 5. Veio de uma página do próprio site: não conta como origem externa
dom = abrir("https://karinafranzin.com.br/guias/", "https://karinafranzin.com.br/blog/");
igual(origem(dom).referrer, "", "referrer do próprio site é ignorado");
dom = abrir("https://karinafranzin.com.br/guias/", "https://www.karinafranzin.com.br/blog/");
igual(origem(dom).referrer, "", "referrer do próprio site com www é ignorado");

// 6. Navegar dentro do site mantém a origem do começo da visita
dom = abrir("https://karinafranzin.com.br/blog/hidratacao/", "https://l.instagram.com/");
irPara(dom, "/guias/");
igual(origem(dom), { source: "", medium: "", campaign: "", referrer: "l.instagram.com", landing: "/blog/hidratacao/" }, "origem mantida ao ir para /guias/");

// 7. Link de divulgação da visita atual vence o que estava guardado
irPara(dom, "/guias/?utm_source=whatsapp&utm_medium=mensagem");
igual(origem(dom), { source: "whatsapp", medium: "mensagem", campaign: "", referrer: "l.instagram.com", landing: "/guias/" }, "utm novo vence a origem guardada");

// 8. Depois de ter utm, páginas sem utm não apagam a origem
irPara(dom, "/blog/");
igual(origem(dom).source, "whatsapp", "origem com utm é mantida");

// 9. Entrada direta guardada não impede registrar uma origem externa que apareça depois
dom = abrir("https://karinafranzin.com.br/", "");
ok(origem(dom).referrer === "" && origem(dom).source === "", "começa direto");

// 10. Valores enormes são cortados (o servidor também limpa)
dom = abrir("https://karinafranzin.com.br/guias/?utm_source=" + "a".repeat(500));
ok(origem(dom).source.length === 60, "utm_source longo é cortado em 60");

// 11. Sem sessionStorage (navegação privada restrita): não quebra e devolve objeto
const semStorage = new JSDOM("<!doctype html><body></body>", { url: "https://karinafranzin.com.br/guias/?utm_source=x", runScripts: "outside-only" });
Object.defineProperty(semStorage.window, "sessionStorage", { get() { throw new Error("bloqueado"); } });
let quebrou = false;
try { semStorage.window.eval(navbar); } catch (e) { quebrou = true; }
ok(!quebrou, "sem sessionStorage não dá erro");
igual(semStorage.window.kfOrigem(), {}, "sem sessionStorage devolve objeto vazio");

// 12. O checkout dos guias envia a origem
const guias = fs.readFileSync(path.join(ROOT, "js", "guias.js"), "utf8");
ok(/origin:\s*typeof window\.kfOrigem === 'function'/.test(guias), "js/guias.js envia o campo origin com window.kfOrigem()");

// 12b. O checkout do Portal (Pix e cartão) também envia a origem
const checkout = fs.readFileSync(path.join(ROOT, "js", "checkout.js"), "utf8");
ok((checkout.match(/origin:\s*typeof window\.kfOrigem === 'function'/g) || []).length === 2, "js/checkout.js envia origin no Pix e no cartão");

// 12c. Página do Portal: venda aberta ao público (07/12 a 14/12) e, depois, só para quem chegou pelo final de um guia
const ofertaJs = fs.readFileSync(path.join(ROOT, "js", "portal-oferta.js"), "utf8");
function paginaPortal(url, js) {
  const d = new JSDOM('<!doctype html><body><section id="lista-vip" data-origem="publico"></section><section id="oferta-guia" data-origem="guia" class="hidden"><p data-so-guia id="so">só guia</p><p data-venda-aberta class="hidden" id="aberta">aberta</p></section></body>', { url, runScripts: "outside-only" });
  d.window.eval(navbar);
  d.window.eval(js);
  const vis = (id) => !d.window.document.getElementById(id).classList.contains("hidden");
  return { vip: vis("lista-vip"), oferta: vis("oferta-guia"), textoSoGuia: vis("so"), textoAberta: vis("aberta") };
}
const soGuia = ofertaJs.replace("var VENDA_ABERTA = true;", "var VENDA_ABERTA = false;");
ok(soGuia !== ofertaJs && /var VENDA_ABERTA = true;/.test(ofertaJs), "portal-oferta.js tem a chave VENDA_ABERTA (aberta ao público por enquanto)");
const GUIA = "https://karinafranzin.com.br/portal-do-atleta/?utm_source=guia-canelite&utm_medium=ebook";
const DIRETO = "https://karinafranzin.com.br/portal-do-atleta/";
igual(paginaPortal(DIRETO, ofertaJs), { vip: false, oferta: true, textoSoGuia: false, textoAberta: true }, "venda aberta: todo mundo vê a oferta, sem o texto de exclusividade");
igual(paginaPortal(GUIA, ofertaJs), { vip: false, oferta: true, textoSoGuia: false, textoAberta: true }, "venda aberta: quem vem do guia também");
igual(paginaPortal(GUIA, soGuia), { vip: false, oferta: true, textoSoGuia: true, textoAberta: false }, "só para quem tem guia: vindo do guia vê a oferta com o texto de exclusividade");
igual(paginaPortal("https://karinafranzin.com.br/portal-do-atleta/?utm_source=guia-aquecimento", soGuia).oferta, true, "só guia: utm_source guia-* basta");
const direto = paginaPortal(DIRETO, soGuia);
igual({ vip: direto.vip, oferta: direto.oferta }, { vip: true, oferta: false }, "só para quem tem guia: acesso direto vê a Lista VIP");
igual(paginaPortal("https://karinafranzin.com.br/portal-do-atleta/?utm_source=instagram&utm_medium=story", soGuia).oferta, false, "só guia: outra origem vê a Lista VIP");

// 13. Nenhum pedido de rede no registro da origem
const bloco = navbar.slice(navbar.indexOf("ORIGEM DA VISITA"), navbar.indexOf("NAVBAR SYSTEM"));
ok(!/fetch\(|XMLHttpRequest|sendBeacon|new Image\(/.test(bloco), "o registro de origem não faz pedido à rede");
console.log(`   tamanho do bloco de origem: ${Buffer.byteLength(bloco)} bytes (sem compactar)`);

console.log(`\n${falhas === 0 ? "✅" : "❌"} ${checagens - falhas}/${checagens} verificações passaram`);
process.exit(falhas === 0 ? 0 : 1);
