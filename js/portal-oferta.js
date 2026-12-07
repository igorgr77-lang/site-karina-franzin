/**
 * Página /portal-do-atleta/: mostra a oferta de lançamento (preço e botão de compra) no lugar da Lista VIP.
 *
 * Dois modos, trocados só pela constante VENDA_ABERTA:
 *  - true  = venda aberta ao público: todo mundo vê a oferta (modo de 07/12 a 13/12/2026; no dia 14 volta para false).
 *  - false = só para quem tem guia: a oferta aparece para quem chegou pelo final de um guia em PDF
 *            (?utm_source=guia-...&utm_medium=ebook, guardado por js/navbar.js, que carrega antes deste arquivo);
 *            os demais veem a Lista VIP. Sem JavaScript, a página mostra a Lista VIP.
 *
 * Isto só decide o que aparece na tela. A regra de verdade está no servidor: PORTAL_SO_PARA_QUEM_TEM_GUIA em
 * src/config/products.ts (backend). Ao mudar uma, mude a outra junto.
 */
(function () {
    'use strict';

    var VENDA_ABERTA = true;

    var origin = typeof window.kfOrigem === 'function' ? window.kfOrigem() : {};
    var fromGuide = /^guia-/.test(origin.source || '') || origin.medium === 'ebook';
    if (!VENDA_ABERTA && !fromGuide) return;

    document.querySelectorAll('[data-origem="guia"]').forEach(function (el) { el.classList.remove('hidden'); });
    document.querySelectorAll('[data-origem="publico"]').forEach(function (el) { el.classList.add('hidden'); });

    // Textos que mudam conforme a venda esteja aberta ao público ou só para quem tem guia
    if (VENDA_ABERTA) {
        document.querySelectorAll('[data-so-guia]').forEach(function (el) { el.classList.add('hidden'); });
        document.querySelectorAll('[data-venda-aberta]').forEach(function (el) { el.classList.remove('hidden'); });
    }

    // Links antigos para a Lista VIP levam à oferta
    if (location.hash === '#lista-vip' || location.hash === '#lista-de-espera') {
        var offer = document.getElementById('oferta-guia');
        if (offer) offer.scrollIntoView();
    }
})();
