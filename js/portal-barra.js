/**
 * Página /portal-do-atleta/: barra fixa de compra no celular (#barra-compra).
 *
 * Aparece quando o botão do topo ([data-barra-depois]) sai da tela e some quando a oferta,
 * a Lista VIP ou a chamada final ([data-barra-some]) estão visíveis, para não repetir o botão que já está ali.
 * O conteúdo (compra ou Lista VIP) é trocado por js/portal-oferta.js pelos atributos data-origem.
 * No desktop a barra fica escondida pelo CSS (lg:hidden).
 */
(function () {
    'use strict';

    var bar = document.getElementById('barra-compra');
    var start = document.querySelector('[data-barra-depois]');
    if (!bar || !start) return;

    var stops = document.querySelectorAll('[data-barra-some]');
    var shown = false;

    function onScreen(el) {
        if (!el.offsetParent && el.getClientRects().length === 0) return false; // escondido (display: none)
        var r = el.getBoundingClientRect();
        return r.bottom > 0 && r.top < window.innerHeight;
    }

    function update() {
        var pastStart = start.getBoundingClientRect().bottom < 0;
        var nearOffer = Array.prototype.some.call(stops, onScreen);
        var show = pastStart && !nearOffer;
        if (show === shown) return;
        shown = show;
        bar.classList.toggle('translate-y-full', !show);
        bar.setAttribute('aria-hidden', show ? 'false' : 'true');
        if (show) bar.removeAttribute('inert'); else bar.setAttribute('inert', '');
        document.body.classList.toggle('barra-compra-on', show);
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
})();
