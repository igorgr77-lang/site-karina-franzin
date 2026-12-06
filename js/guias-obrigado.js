/**
 * Tela de obrigado dos guias (/guias/obrigado.html): mostra o nome do guia e dispara a conversão
 * "purchase" do GA4 uma única vez (os dados ficam no sessionStorage até aqui e são apagados em seguida).
 */
(function () {
    'use strict';

    var NAMES = {
        ebook_aquecimento: 'o guia O que fazer antes da corrida',
        ebook_mobilidade: 'o guia Mobilidade para a corrida de rua',
        ebook_canelite: 'o guia Canelite',
        kit_guias: 'os três guias do kit'
    };

    var key = new URLSearchParams(location.search).get('guia');
    var nameEl = document.querySelector('[data-guia-nome]');
    if (nameEl && NAMES[key]) nameEl.textContent = NAMES[key];

    var purchase = null;
    try {
        purchase = JSON.parse(sessionStorage.getItem('guias_compra') || 'null');
        sessionStorage.removeItem('guias_compra');
    } catch (e) { purchase = null; }

    if (purchase && typeof window.gtag === 'function') {
        window.gtag('event', 'purchase', {
            transaction_id: purchase.txid,
            currency: 'BRL',
            value: purchase.price,
            items: [{ item_id: purchase.key, item_name: purchase.name, price: purchase.price, quantity: 1 }]
        });
    }

    document.querySelectorAll('[data-evento]').forEach(function (link) {
        link.addEventListener('click', function () {
            if (typeof window.gtag === 'function') window.gtag('event', link.getAttribute('data-evento'), { guia: key || '' });
        });
    });
})();
