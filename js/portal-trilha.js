/**
 * Página /portal-do-atleta/: passo a passo em forma de pista ([data-trilha]).
 *
 * A trilha liga os números dos passos em zigue-zague, da Largada à Chegada. Conforme a pessoa rola a página,
 * a parte laranja avança, o marcador corre por ela e cada passo acende quando o marcador chega nele.
 * O desenho é recalculado a partir da posição real dos números, então acompanha qualquer largura de tela.
 * Sem JavaScript (ou com "reduzir movimento"), todos os passos aparecem acesos e a trilha fica completa.
 */
(function () {
    'use strict';

    var root = document.querySelector('[data-trilha]');
    if (!root) return;

    var svg = root.querySelector('[data-trilha-svg]');
    var base = root.querySelector('[data-trilha-fundo]');
    var color = root.querySelector('[data-trilha-cor]');
    var mask = root.querySelector('[data-trilha-mascara]');
    var marker = root.querySelector('[data-trilha-marcador]');
    var steps = Array.prototype.slice.call(root.querySelectorAll('[data-trilha-passo]'));
    var nums = steps.map(function (step) { return step.querySelector('[data-trilha-num]'); });
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var length = 0;
    var centers = [];
    var RADIUS = 22;   // raio das curvas da trilha

    function center(el, box) {
        var r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    }

    function build() {
        var box = root.getBoundingClientRect();
        svg.setAttribute('width', box.width);
        svg.setAttribute('height', box.height);
        centers = nums.map(function (n) { return center(n, box); });

        var d = 'M' + centers[0].x + ' 0';
        centers.forEach(function (p, i) {
            d += ' L' + p.x + ' ' + p.y;
            var q = centers[i + 1];
            if (!q) return;
            // A curva passa no meio do espaço entre um passo e o seguinte
            var bottom = steps[i].getBoundingClientRect().bottom - box.top;
            var top = steps[i + 1].getBoundingClientRect().top - box.top;
            var y = (bottom + top) / 2;
            var dir = q.x > p.x ? 1 : -1;
            d += ' L' + p.x + ' ' + (y - RADIUS) +
                ' Q' + p.x + ' ' + y + ' ' + (p.x + dir * RADIUS) + ' ' + y +
                ' L' + (q.x - dir * RADIUS) + ' ' + y +
                ' Q' + q.x + ' ' + y + ' ' + q.x + ' ' + (y + RADIUS);
        });
        var last = centers[centers.length - 1];
        d += ' L' + last.x + ' ' + box.height;

        base.setAttribute('d', d);
        color.setAttribute('d', d);
        mask.setAttribute('d', d);
        length = base.getTotalLength();
        mask.style.strokeDasharray = length + ' ' + length;
    }

    function update() {
        if (!length) return;
        var box = root.getBoundingClientRect();
        // O marcador acompanha uma linha imaginária a 60% da altura da tela
        var progress = (window.innerHeight * 0.6 - box.top) / box.height;
        progress = reduceMotion ? 1 : Math.max(0, Math.min(1, progress));
        var drawn = length * progress;
        mask.style.strokeDashoffset = String(length - drawn);

        var point = base.getPointAtLength(drawn);
        marker.style.transform = 'translate(' + (point.x - 11) + 'px,' + (point.y - 11) + 'px)';

        steps.forEach(function (step, i) {
            step.classList.toggle('ativo', progress >= 1 || point.y >= centers[i].y - 2);
        });
    }

    function rebuild() { build(); update(); }

    root.classList.add('trilha-js');
    rebuild();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', rebuild);
    // A troca de textos (js/portal-oferta.js) e a chegada das fontes mudam a altura dos passos
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
    window.addEventListener('load', rebuild);
})();
