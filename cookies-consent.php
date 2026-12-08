<?php
/**
 * BonosPremium - Banner de consentimiento de cookies (RGPD / Ley europea)
 * Se muestra hasta que el usuario acepta (all) o rechaza las no esenciales (essential).
 * La elección se guarda en la cookie bp_cookie_consent (180 días).
 */
?>
<div id="bp-cookie-banner" class="bp-cookie-banner" role="dialog" aria-label="Aviso de cookies" aria-live="polite" style="display:none;">
    <div class="bp-cookie-banner-inner">
        <div class="bp-cookie-text">
            <p>
                <!-- <strong>Tu privacidad importa</strong><br> -->
                Usamos cookies propias (necesarias para el funcionamiento de la tienda) y de terceros
                (Google y Facebook) para medir audiencia y mostrar publicidad personalizada.
                Puedes aceptarlas todas, solo las esenciales o consultar nuestra política de cookies.
            </p>
            <a href="<?php echo esc_url(home_url('/politica-de-cookies')); ?>">Más información</a>
        </div>
        <div class="bp-cookie-actions">
            <button type="button" class="bp-cookie-btn bp-cookie-accept" onclick="bpCookieAccept()">ACEPTAR</button>
            <!-- <button type="button" class="bp-cookie-btn bp-cookie-essential" onclick="bpCookieEssential()">Solo esenciales</button> -->
        </div>
    </div>
</div>

<style>
/* 25/11/2026: con el banner visible, la barra fija de compra se sube para que
   no quede tapada (el banner tiene z-index mayor). */
:root { --bp-cookie-h: 0px; }
body.bp-cookie-open .bp-single-cart,
body.bp-cookie-open .bp-single-summary:has(.variations_form) .single_variation_wrap {
    bottom: var(--bp-cookie-h, 0px) !important;
}
.bp-cookie-banner {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 99999;
    background: rgba(0,0,0,.7);
    box-shadow: 0 -4px 24px rgba(0,0,0,.25);
    border-top: 1px solid rgba(255,255,255,.15);
    padding: 16px 20px 18px;
    transform: translateY(105%);
    transition: transform .35s ease;
}
.bp-cookie-banner.bp-cookie-visible { transform: translateY(0); }
.bp-cookie-banner-inner {
    max-width: 1100px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 18px;
    flex-wrap: wrap;
}
.bp-cookie-text {
    flex: 1 1 340px;
    font-size: 13px;
    color: rgba(255,255,255,.9);
    line-height: 1.55;
	text-align: center;
}
.bp-cookie-text p { margin: 0 0 6px; }
.bp-cookie-text strong { color: #ffffff; }
.bp-cookie-text a {
    /* FIX Félix 11/08: color primario light de la plantilla */
    color: var(--bp-white, #ffffff);
    font-weight: 700;
    text-decoration: none;
    font-size: 13px;
}
.bp-cookie-text a:hover { text-decoration: underline; }
.bp-cookie-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    flex: 1 1 100%;
    justify-content: center;
}
.bp-cookie-btn {
    border: none;
    /* FIX Félix 11/08: botones menos altos (padding vertical reducido) */
    padding: 10px 30px;
    font-size: 13px;
    cursor: pointer;
    transition: all .2s;
    font-family: inherit;
    line-height: 1.4;
}
/* FIX Félix 11/08: colores con las variables primarias de la plantilla */
.bp-cookie-accept { background: var(--bp-primary); color: #fff; box-shadow: 0 3px 10px rgba(var(--bp-primary-rgb), .35); }
.bp-cookie-accept:hover { background: var(--bp-primary-dark); }
.bp-cookie-essential { background: transparent; color: #fff; border: 1.5px solid rgba(255,255,255,.6); }
.bp-cookie-essential:hover { border-color: #ffffff; background: rgba(255,255,255,.1); }
@media (max-width: 640px) {
    .bp-cookie-banner { padding: 14px 16px 16px; }
    /* FIX 21/10 (Félix): el botón no ocupa todo el ancho, solo el de su texto + padding */
    .bp-cookie-btn { flex: 0 0 auto; text-align: center; }
}
</style>

<script>
// 25/11/2026: helpers en ámbito GLOBAL. Antes vivían dentro del bloque de arranque
// y bpCookieAccept() (definida fuera) lanzaba ReferenceError al pulsar ACEPTAR:
// el banner no se ocultaba. En navegadores integrados (Google/apps iOS) las cookies
// pueden estar bloqueadas, así que se usa localStorage como respaldo.
function bpGetCookie(name) {
    var m = document.cookie.match('(^|; )' + name + '=([^;]*)');
    if (m) return decodeURIComponent(m[2]);
    try { return localStorage.getItem('bp_' + name) || ''; } catch (e) { return ''; }
}

function bpSetConsent(value) {
    var guardada = false;
    try {
        document.cookie = 'bp_cookie_consent=' + value + '; max-age=15552000; path=/; SameSite=Lax';
        guardada = document.cookie.indexOf('bp_cookie_consent=' + value) !== -1;
    } catch (e) { guardada = false; }
    try { localStorage.setItem('bp_bp_cookie_consent', value); } catch (e) {}
    return guardada;
}

(function() {
    var banner = document.getElementById('bp-cookie-banner');
    if (!banner) return;
    var consent = bpGetCookie('bp_cookie_consent');
    if (consent === 'all' || consent === 'essential') {
        banner.parentNode.removeChild(banner);
        document.body.classList.remove('bp-cookie-open');
        return;
    }
    banner.style.display = 'block';
    setTimeout(function() {
        banner.classList.add('bp-cookie-visible');
        document.body.classList.add('bp-cookie-open');
        document.documentElement.style.setProperty('--bp-cookie-h', banner.offsetHeight + 'px');
    }, 80);
})();

function bpCookieRelease() {
    document.body.classList.remove('bp-cookie-open');
    document.documentElement.style.removeProperty('--bp-cookie-h');
}

// Aceptar todas: guarda la elección, oculta el banner y actualiza Consent Mode.
// Sin recarga: en WebView la cookie puede no persistir y el banner volvería a salir.
function bpCookieAccept() {
    bpSetConsent('all');
    var _b = document.getElementById('bp-cookie-banner');
    if (_b) { _b.classList.remove('bp-cookie-visible'); _b.style.display = 'none'; }
    bpCookieRelease();
    var d = window.dataLayer || (window.dataLayer = []);
    (function() {
        function g() { d.push(arguments); }
        g('consent', 'update', {
            'ad_storage': 'granted',
            'ad_user_data': 'granted',
            'ad_personalization': 'granted',
            'analytics_storage': 'granted',
            'functionality_storage': 'granted',
            'personalization_storage': 'granted'
        });
    })();
}

// Solo esenciales: guarda elección y oculta el banner.
function bpCookieEssential() {
    bpSetConsent('essential');
    var banner = document.getElementById('bp-cookie-banner');
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    bpCookieRelease();
}
</script>
