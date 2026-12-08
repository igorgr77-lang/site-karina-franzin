/**
 * Página /portal-do-atleta/: amplia as telas do aplicativo ([data-ampliar]) ao tocar nelas.
 *
 * Abre a imagem grande num <dialog> (#ampliar-tela). Fecha pelo X, tocando fora da imagem
 * ou com a tecla Esc. Enquanto está aberta, a página de trás não rola.
 */
(function () {
    'use strict';

    var dialog = document.getElementById('ampliar-tela');
    var gatilhos = document.querySelectorAll('[data-ampliar]');
    if (!dialog || !gatilhos.length || typeof dialog.showModal !== 'function') return;

    var img = dialog.querySelector('[data-ampliar-img]');
    var legenda = dialog.querySelector('[data-ampliar-legenda]');
    var fechar = dialog.querySelector('[data-ampliar-fechar]');

    function abrir(botao) {
        var origem = botao.querySelector('img');
        img.src = origem.currentSrc || origem.src;
        img.alt = origem.alt;
        legenda.textContent = botao.getAttribute('data-ampliar') || '';
        document.documentElement.style.overflow = 'hidden';
        dialog.showModal();
    }

    Array.prototype.forEach.call(gatilhos, function (botao) {
        botao.addEventListener('click', function () { abrir(botao); });
    });

    function fecharTela() {
        if (dialog.open) dialog.close();
        document.documentElement.style.overflow = '';
    }

    fechar.addEventListener('click', fecharTela);

    // Toque em qualquer lugar que não seja a imagem fecha (fundo escuro, legenda, margens).
    dialog.addEventListener('click', function (e) {
        if (e.target !== img) fecharTela();
    });

    // Esc (e o "voltar" do Android): fecha pelo mesmo caminho, que já libera a rolagem.
    dialog.addEventListener('cancel', function (e) {
        e.preventDefault();
        fecharTela();
    });

    // Rede de segurança para qualquer outro jeito de fechar (se não tiver sido reaberto nesse meio-tempo).
    dialog.addEventListener('close', function () {
        if (!dialog.open) document.documentElement.style.overflow = '';
    });
})();
