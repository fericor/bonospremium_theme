/* Autocompletado del buscador del header — BonosPremium */
(function () {
    'use strict';
    if (typeof bpAC === 'undefined') { return; }

    var MIN = parseInt(bpAC.min, 10) || 2;

    function esc(t) {
        var d = document.createElement('div');
        d.textContent = t == null ? '' : t;
        return d.innerHTML;
    }

    function montar(input) {
        var form = input.form || input.closest('form');
        if (!form) { return; }
        // El .bp-search-form lleva overflow:hidden: el desplegable va al contenedor padre
        var wrap = form.closest('.bp-search-overlay-inner') || form.closest('.bp-header-search-desktop') || form.parentNode;
        if (!wrap) { return; }
        if (wrap.getAttribute('data-bp-ac') === '1') { return; }
        wrap.setAttribute('data-bp-ac', '1');
        wrap.classList.add('bp-ac-wrap');

        var box = document.createElement('div');
        box.className = 'bp-ac';
        box.setAttribute('role', 'listbox');
        box.setAttribute('aria-live', 'polite');
        wrap.appendChild(box);

        var items = [], activo = -1, timer = null, ctrl = null;
        var total = 0, termino = '';

        function cerrar() {
            box.classList.remove('abierto');
            box.innerHTML = '';
            items = []; activo = -1;
        }

        function pie() {
            var n = (typeof total === 'number') ? total : items.length;
            var txt = (n === 1) ? (bpAC.uno || '1 resultado') : (n + ' ' + (bpAC.varios || 'resultados'));
            var d = document.createElement('div');
            d.className = 'bp-ac-foot';
            d.innerHTML = esc(txt) + ' ' + esc(bpAC.para || 'para') + ' «' + esc(termino || input.value) + '»';
            box.appendChild(d);
        }

        function pintar() {
            box.innerHTML = '';
            if (!items.length) {
                box.innerHTML = '<div class="bp-ac-vacio">' + esc(bpAC.nores) + ' «' + esc(input.value) + '»</div>';
                box.classList.add('abierto');
                return;
            }
            items.forEach(function (it, i) {
                var a = document.createElement('a');
                a.className = 'bp-ac-item' + (i === activo ? ' activo' : '');
                a.href = it.u;
                a.setAttribute('role', 'option');
                a.innerHTML = '<img class="bp-ac-img" src="' + esc(it.i) + '" alt="" loading="lazy" />' +
                              '<span class="bp-ac-txt"><span class="bp-ac-tit">' + esc(it.t) + '</span>' +
                              '<span class="bp-ac-precio">' + (it.p || '') + '</span></span>';
                a.addEventListener('mouseenter', function () { activo = i; marcar(); });
                box.appendChild(a);
            });
            pie();
            box.classList.add('abierto');
            var cont = document.querySelector('.bp-search-overlay.open .bp-ac');
            if (cont) { box.scrollTop = 0; }
        }

        function marcar() {
            Array.prototype.forEach.call(box.children, function (el, i) {
                if (el.classList) { el.classList.toggle('activo', i === activo); }
            });
            var act = box.children[activo];
            if (act && act.scrollIntoView) { act.scrollIntoView({ block: 'nearest' }); }
        }

        function pedir() {
            var q = input.value.trim();
            if (q.length < MIN) { cerrar(); return; }
            if (ctrl && ctrl.abort) { ctrl.abort(); }
            ctrl = ('AbortController' in window) ? new AbortController() : null;
            box.innerHTML = '<div class="bp-ac-load">Buscando…</div>';
            box.classList.add('abierto');
            fetch(bpAC.url + '?action=bp_autocomplete&q=' + encodeURIComponent(q),
                  { credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined })
                .then(function (r) { return r.json(); })
                .then(function (j) {
                    if (!j || !j.success) { throw new Error('bad'); }
                    items = j.data.items || [];
                    total = (typeof j.data.total === 'number') ? j.data.total : items.length;
                    termino = j.data.q || q;
                    activo = -1;
                    pintar();
                })
                .catch(function (e) {
                    if (e && e.name === 'AbortError') { return; }
                    items = [];
                    box.innerHTML = '<div class="bp-ac-vacio">' + esc(bpAC.err) + '</div>';
                    box.classList.add('abierto');
                });
        }

        input.setAttribute('autocomplete', 'off');
        input.setAttribute('aria-autocomplete', 'list');

        input.addEventListener('input', function () {
            window.clearTimeout(timer);
            timer = window.setTimeout(pedir, 220);
        });

        input.addEventListener('focus', function () {
            if (items.length) { box.classList.add('abierto'); }
        });

        input.addEventListener('keydown', function (e) {
            var abierto = box.classList.contains('abierto');
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (!abierto || !items.length) { return; }
                e.preventDefault();
                activo = e.key === 'ArrowDown'
                    ? (activo + 1) % items.length
                    : (activo - 1 + items.length) % items.length;
                marcar();
            } else if (e.key === 'Enter') {
                if (abierto && activo > -1 && items[activo]) {
                    e.preventDefault();
                    window.location.href = items[activo].u;
                }
            } else if (e.key === 'Escape') {
                cerrar();
            }
        });

        document.addEventListener('click', function (e) {
            if (!wrap.contains(e.target)) { cerrar(); }
        });

        input.addEventListener('blur', function () {
            window.setTimeout(function () { if (!wrap.contains(document.activeElement)) { cerrar(); } }, 150);
        });
    }

    function init() {
        Array.prototype.forEach.call(document.querySelectorAll('form.bp-search-form input[name="s"]'), montar);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
