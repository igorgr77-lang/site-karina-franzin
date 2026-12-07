/**
 * Checkout dos guias em PDF (página /guias/).
 * Só Pix: gera a cobrança no backend (POST /api/payments/efi/checkout-pix com productKey),
 * mostra o QR Code e consulta o pagamento até confirmar; aí leva para /guias/obrigado.html.
 * O PDF é enviado por e-mail pelo backend quando o Pix é confirmado.
 */
(function () {
    'use strict';

    var API_BASE_URL = (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
        ? 'http://localhost:3000'
        : 'https://api-contas-karina.onrender.com';
    var POLL_MS = 4000;
    var POLL_MAX_MS = 30 * 60 * 1000;
    var STORAGE_KEY = 'guias_compra';

    var modal = document.getElementById('guia-checkout');
    if (!modal) return;

    var form = document.getElementById('checkout-form');
    var fields = {
        nome: document.getElementById('ck-nome'),
        email: document.getElementById('ck-email'),
        email2: document.getElementById('ck-email2'),
        whats: document.getElementById('ck-whats'),
        cpf: document.getElementById('ck-cpf')
    };
    var errorBox = modal.querySelector('[data-checkout-erro]');
    var submitBtn = modal.querySelector('[data-checkout-enviar]');
    var submitHtml = submitBtn.innerHTML;
    var current = null;      // { key, name, price }
    var pollTimer = null;
    var pollStarted = 0;
    var lastFocus = null;

    function gtagSafe() {
        if (typeof window.gtag === 'function') window.gtag.apply(null, arguments);
    }

    function brl(value) {
        return 'R$ ' + value.toFixed(2).replace('.', ',');
    }

    function item(product) {
        return { item_id: product.key, item_name: product.name, price: product.price, quantity: 1 };
    }

    // ---------- Etapas do modal ----------
    function showStep(name) {
        modal.querySelectorAll('[data-etapa]').forEach(function (el) {
            el.hidden = el.getAttribute('data-etapa') !== name;
        });
    }

    function open(product) {
        current = product;
        lastFocus = document.activeElement;
        modal.querySelector('[data-checkout-nome]').textContent = product.name;
        modal.querySelector('[data-checkout-preco]').textContent = brl(product.price);
        setError('');
        showStep('dados');
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
        setTimeout(function () { fields.nome.focus(); }, 50);
        gtagSafe('event', 'begin_checkout', { currency: 'BRL', value: product.price, items: [item(product)] });
    }

    function close() {
        stopPolling();
        modal.hidden = true;
        document.body.style.overflow = '';
        if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function setError(message) {
        errorBox.textContent = message || '';
        errorBox.classList.toggle('hidden', !message);
    }

    function setLoading(loading) {
        submitBtn.disabled = loading;
        submitBtn.innerHTML = loading ? 'Gerando o Pix...' : submitHtml;
        if (!loading && window.lucide) window.lucide.createIcons();
    }

    // ---------- Máscaras e validação ----------
    function digits(value) { return String(value || '').replace(/\D/g, ''); }

    function maskCpf(value) {
        var d = digits(value).slice(0, 11);
        return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    }

    function maskPhone(value) {
        var d = digits(value).slice(0, 11);
        if (d.length <= 2) return d.length ? '(' + d : '';
        if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
        if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
        return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    }

    function isValidCpf(value) {
        var cpf = digits(value);
        if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
        for (var t = 9; t < 11; t++) {
            var sum = 0;
            for (var i = 0; i < t; i++) sum += parseInt(cpf.charAt(i), 10) * (t + 1 - i);
            var check = (sum * 10) % 11 % 10;
            if (check !== parseInt(cpf.charAt(t), 10)) return false;
        }
        return true;
    }

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    var rules = {
        nome: function () { return fields.nome.value.trim().split(/\s+/).length >= 2 && fields.nome.value.trim().length >= 5; },
        email: function () { return EMAIL_RE.test(fields.email.value.trim()); },
        email2: function () { return fields.email2.value.trim().toLowerCase() === fields.email.value.trim().toLowerCase() && fields.email2.value.trim() !== ''; },
        whats: function () { var d = digits(fields.whats.value); return d.length === 10 || d.length === 11; },
        cpf: function () { return isValidCpf(fields.cpf.value); }
    };

    function check(name) {
        var ok = rules[name]();
        fields[name].setAttribute('aria-invalid', ok ? 'false' : 'true');
        return ok;
    }

    fields.cpf.addEventListener('input', function () { fields.cpf.value = maskCpf(fields.cpf.value); });
    fields.whats.addEventListener('input', function () { fields.whats.value = maskPhone(fields.whats.value); });
    Object.keys(fields).forEach(function (name) {
        fields[name].addEventListener('blur', function () { if (fields[name].value) check(name); });
        fields[name].addEventListener('input', function () {
            if (fields[name].getAttribute('aria-invalid') === 'true') check(name);
        });
    });

    // ---------- Envio e Pix ----------
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        setError('');
        var firstInvalid = null;
        Object.keys(rules).forEach(function (name) {
            if (!check(name) && !firstInvalid) firstInvalid = fields[name];
        });
        if (firstInvalid) { firstInvalid.focus(); return; }

        setLoading(true);
        fetch(API_BASE_URL + '/api/payments/efi/checkout-pix', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: fields.nome.value.trim(),
                email: fields.email.value.trim().toLowerCase(),
                phone: digits(fields.whats.value),
                cpf: digits(fields.cpf.value),
                productKey: current.key,
                // De onde a pessoa veio (guardado por js/navbar.js); o sistema limpa e mostra no painel
                origin: typeof window.kfOrigem === 'function' ? window.kfOrigem() : undefined
            })
        })
            .then(function (res) {
                return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; });
            })
            .then(function (result) {
                setLoading(false);
                if (!result.ok || !result.body.success) {
                    var msg = (result.body && result.body.message) || 'Não foi possível gerar o Pix agora. Tente de novo em instantes.';
                    setError(msg);
                    return;
                }
                var data = result.body.data || {};
                if (data.status === 'OWNED') {
                    modal.querySelector('[data-checkout-ja-tem-msg]').textContent = data.message;
                    showStep('ja-tem');
                    return;
                }
                if (data.status === 'PAID') {
                    goToThanks(null);
                    return;
                }
                showPix(data);
            })
            .catch(function () {
                setLoading(false);
                setError('Sem conexão com o servidor. Confira sua internet e tente de novo.');
            });
    });

    function showPix(data) {
        var holder = modal.querySelector('[data-checkout-qr]');
        holder.innerHTML = '';
        var img = document.createElement('img');
        img.src = data.imagemQrcode;
        img.alt = 'QR Code do Pix';
        img.width = 200;
        img.height = 200;
        img.className = 'w-full h-full';
        holder.appendChild(img);
        modal.querySelector('[data-checkout-copia]').value = data.qrcode || '';
        showStep('pix');
        if (window.lucide) window.lucide.createIcons();
        gtagSafe('event', 'add_payment_info', { currency: 'BRL', value: current.price, payment_type: 'pix', items: [item(current)] });
        startPolling(data.txid);
    }

    modal.querySelector('[data-checkout-copiar]').addEventListener('click', function () {
        var input = modal.querySelector('[data-checkout-copia]');
        var label = this.querySelector('span');
        var done = function () {
            label.textContent = 'Código copiado';
            setTimeout(function () { label.textContent = 'Copiar código'; }, 2500);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(input.value).then(done, function () { input.select(); document.execCommand('copy'); done(); });
        } else {
            input.select();
            document.execCommand('copy');
            done();
        }
    });

    function startPolling(txid) {
        stopPolling();
        if (!txid) return;
        pollStarted = Date.now();
        pollTimer = setInterval(function () {
            if (Date.now() - pollStarted > POLL_MAX_MS) { stopPolling(); return; }
            fetch(API_BASE_URL + '/api/payments/status/' + encodeURIComponent(txid))
                .then(function (res) { return res.json(); })
                .then(function (body) {
                    if (body && body.data && body.data.status === 'PAID') {
                        stopPolling();
                        goToThanks(txid);
                    }
                })
                .catch(function () { /* tenta de novo no próximo ciclo */ });
        }, POLL_MS);
    }

    function stopPolling() {
        if (pollTimer) clearInterval(pollTimer);
        pollTimer = null;
    }

    function goToThanks(txid) {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
                key: current.key, name: current.name, price: current.price, txid: txid || ('pix-' + Date.now())
            }));
        } catch (e) { /* navegação privada sem storage: segue sem o evento de compra */ }
        location.href = '/guias/obrigado.html?guia=' + encodeURIComponent(current.key);
    }

    // ---------- Abrir e fechar ----------
    document.querySelectorAll('[data-guia-key]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            open({
                key: btn.getAttribute('data-guia-key'),
                name: btn.getAttribute('data-guia-name'),
                price: parseFloat(btn.getAttribute('data-guia-price'))
            });
        });
    });

    modal.querySelectorAll('[data-checkout-fechar]').forEach(function (btn) {
        btn.addEventListener('click', close);
    });
    modal.addEventListener('click', function (event) { if (event.target === modal) close(); });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !modal.hidden) close();
    });
})();
