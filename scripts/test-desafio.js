#!/usr/bin/env node
/**
 * Verificação da página /desafio/ (roda: npm run test:desafio).
 * Abre a página gerada num navegador simulado (jsdom), confere as regras que têm de aparecer antes da
 * compra e envia a lista de aviso com um servidor de mentira. Não fala com a internet.
 */
"use strict";

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
let falhas = 0;
let checagens = 0;
const ok = (cond, msg) => { checagens++; if (!cond) { falhas++; console.log(`   ❌ ${msg}`); } };
const espera = () => new Promise((r) => setTimeout(r, 30));

(async () => {
  console.log("Página do desafio");
  const html = read("desafio/index.html");
  const dom = new JSDOM(html, { url: "https://karinafranzin.com.br/desafio/", runScripts: "outside-only" });
  const { window } = dom;
  const doc = window.document;
  const texto = doc.querySelector("main").textContent.replace(/\s+/g, " ");

  ok(!html.includes("NAVBAR_PLACEHOLDER") && !html.includes("FOOTER_PLACEHOLDER"), "menu e rodapé foram colocados");
  ok(!html.includes("?v=auto"), "arquivos com versão");
  for (const trecho of ["R$ 100", "22/02", "07/03", "08/03", "04/04", "14/03", "05 e 06/04", "10 dos 12", "18 anos", "7 dias", "lance no sistema na hora"]) {
    ok(texto.includes(trecho), `a página diz "${trecho}"`);
  }
  ok(!/bronze/i.test(texto), "a oferta do Bronze não aparece na página de venda");
  ok(doc.querySelector('link[rel="canonical"]').href === "https://karinafranzin.com.br/desafio/", "endereço canônico");
  ok(doc.querySelector("#inscricao").dataset.fecha === "2027-03-07", "data de fechamento das vendas");
  ok(doc.querySelector("[data-cta]").textContent.trim() === "Quero ser avisado", "botão antes das vendas");

  // Lista de aviso
  const pedidos = [];
  let opcoes;
  window.turnstile = { render: (_el, o) => { opcoes = o; return "w"; }, execute: () => opcoes.callback("captcha"), reset: () => {} };
  window.fetch = (url, init) => {
    pedidos.push({ url, body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ success: true }) });
  };
  window.eval(read("js/waitlist.js"));
  await espera();

  const enviar = () => doc.getElementById("waitlist-form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  doc.getElementById("wl-name").value = "Pessoa de Teste";
  doc.getElementById("wl-email").value = "pessoa@teste.invalid";
  doc.getElementById("wl-phone").value = "17999999999";
  enviar();
  await espera();
  ok(pedidos.length === 0, "sem marcar o aceite, nada é enviado");

  doc.getElementById("wl-consent").checked = true;
  enviar();
  await espera();
  ok(pedidos.length === 1, "envia uma vez");
  ok(pedidos[0] && pedidos[0].body.product === "desafio_30_dias" && pedidos[0].body.consent === true, "vai para a lista do desafio");
  ok(!doc.getElementById("waitlist-success").classList.contains("hidden"), "mostra a confirmação");

  window.close();
  console.log(falhas ? `\n${falhas} de ${checagens} falharam` : `\nOK: ${checagens} checagens`);
  process.exit(falhas ? 1 : 0);
})().catch((erro) => { console.error(erro); process.exit(1); });
