// Página da marca: versões, downloads, copiar cor, K interativo e teste de fonte.
(function () {
  const ARQUIVOS = [
    { id: 'kf-selo-colorido', nome: 'Selo colorido', uso: 'Perfil, camiseta, adesivo', bg: 'claro' },
    { id: 'kf-selo-preto', nome: 'Selo preto', uso: 'Uma cor, fundo claro', bg: 'claro' },
    { id: 'kf-selo-branco', nome: 'Selo branco', uso: 'Uma cor, fundo escuro', bg: 'escuro' },
    { id: 'kf-horizontal-claro', nome: 'Horizontal claro', uso: 'Fundo claro', bg: 'claro' },
    { id: 'kf-horizontal-escuro', nome: 'Horizontal escuro', uso: 'Fundo escuro · topo do site', bg: 'escuro' },
    { id: 'kf-horizontal-laranja', nome: 'Horizontal laranja', uso: 'Fundo laranja · faixa da tenda', bg: 'laranja' },
    { id: 'kf-vertical-claro', nome: 'Vertical claro', uso: 'Fundo claro', bg: 'claro' },
    { id: 'kf-vertical-escuro', nome: 'Vertical escuro', uso: 'Fundo escuro', bg: 'escuro' },
    { id: 'kf-vertical-laranja', nome: 'Vertical laranja', uso: 'Wind banner, story', bg: 'laranja' },
    { id: 'kf-k-laranja', nome: 'K laranja', uso: 'Fundo claro ou escuro', bg: 'escuro' },
    { id: 'kf-k-preto', nome: 'K preto', uso: 'Fundo claro ou laranja', bg: 'laranja' },
    { id: 'kf-k-branco', nome: 'K branco', uso: 'Fundo escuro ou laranja', bg: 'laranja' },
    { id: 'kf-k-branco-sobre-laranja', nome: 'Ícone laranja', uso: 'Ícone do site e de app', bg: 'claro' },
    { id: 'kf-k-branco-sobre-preto', nome: 'Ícone preto', uso: 'Avatar alternativo', bg: 'claro' },
  ];
  const BASE = '/assets/marca/';

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  const grade = document.getElementById('grade-versoes');
  ARQUIVOS.forEach((a) => grade.appendChild(el(
    `<article class="card"><div class="card-prev bg-${a.bg}"><img src="${BASE}${a.id}.svg" alt="${a.nome}" loading="lazy"></div>`
    + `<div class="card-info"><h3>${a.nome}<small>${a.uso}</small></h3><div class="bt-grupo">`
    + `<a class="bt" href="${BASE}${a.id}.svg" download>SVG</a><a class="bt" href="${BASE}png/${a.id}-1024.png" download>PNG</a></div></div></article>`,
  )));

  const lista = document.getElementById('lista-downloads');
  ARQUIVOS.forEach((a) => lista.appendChild(el(
    `<li><span>${a.nome}</span><span class="bt-grupo"><a class="bt" href="${BASE}${a.id}.svg" download>SVG</a>`
    + `<a class="bt" href="${BASE}png/${a.id}-512.png" download>PNG 512</a><a class="bt" href="${BASE}png/${a.id}-1024.png" download>PNG 1024</a></span></li>`,
  )));
  lista.appendChild(el(`<li><span>Selo para foto de perfil</span><span class="bt-grupo"><a class="bt" href="${BASE}png/kf-selo-colorido-perfil-1080.png" download>PNG 1080</a></span></li>`));

  const aviso = document.getElementById('aviso');
  let avisoTimer;
  function avisar(texto) {
    aviso.textContent = texto;
    aviso.classList.add('ver');
    clearTimeout(avisoTimer);
    avisoTimer = setTimeout(() => aviso.classList.remove('ver'), 1800);
  }
  document.querySelectorAll('[data-copiar]').forEach((b) => b.addEventListener('click', async () => {
    const valor = b.dataset.copiar;
    try {
      await navigator.clipboard.writeText(valor);
      avisar(`${valor} copiado`);
    } catch (e) {
      avisar(`Copie manualmente: ${valor}`);
    }
  }));

  const k = document.getElementById('k-explode');
  const alternar = () => k.classList.toggle('aberto');
  k.addEventListener('click', alternar);
  k.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternar(); }
  });

  const entrada = document.getElementById('teste-fonte');
  const saida = document.getElementById('teste-saida');
  entrada.addEventListener('input', () => { saida.textContent = entrada.value.trim() || 'Bora pro 10K'; });
}());
