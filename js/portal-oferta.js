/**
 * Página /portal-do-atleta/: mostra a oferta de lançamento só para quem chegou pelo final de um guia em PDF.
 *
 * O link dos guias leva ?utm_source=guia-...&utm_medium=ebook (a origem é guardada por js/navbar.js, que carrega
 * antes deste arquivo). Quem chega assim vê o preço de lançamento e o botão de compra no lugar da Lista VIP.
 * Quem chega de outro jeito vê a Lista VIP. Sem JavaScript, a página mostra a Lista VIP.
 *
 * Isto só decide o que aparece na tela. A regra de verdade está no servidor: o checkout do Portal só vende para
 * quem já comprou um guia (e-mail, CPF ou telefone), então abrir a oferta por outro caminho não libera a compra.
 */
(function () {
    'use strict';

    var origin = typeof window.kfOrigem === 'function' ? window.kfOrigem() : {};
    var fromGuide = /^guia-/.test(origin.source || '') || origin.medium === 'ebook';
    if (!fromGuide) return;

    document.querySelectorAll('[data-origem="guia"]').forEach(function (el) { el.classList.remove('hidden'); });
    document.querySelectorAll('[data-origem="publico"]').forEach(function (el) { el.classList.add('hidden'); });

    // Links antigos para a Lista VIP levam à oferta
    if (location.hash === '#lista-vip' || location.hash === '#lista-de-espera') {
        var offer = document.getElementById('oferta-guia');
        if (offer) offer.scrollIntoView();
    }
})();
