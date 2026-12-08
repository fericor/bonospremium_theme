jQuery(document).ready(function($) {
    // ===== HEADER DROPDOWN (menú hamburguesa) =====
    var $menuToggle = $('.bp-menu-toggle');
    var $userMenu = $('.bp-user-nav-menu');

    // Determinar si estamos en inicio o en categorías/archivo de productos
    // (clases del body: home, page-id..., post-type-archive-product, tax-product_cat, archive)
    function bpIsNavPage() {
        var $body = document.body;
        // Inicio (home) o archivo de productos o categoría de producto
        return $body.classList.contains('home')
            || $body.classList.contains('post-type-archive-product')
            || $body.classList.contains('tax-product_cat')
            || $body.classList.contains('woocommerce-page') && $body.classList.contains('archive')
            || $body.classList.contains('blog');
    }

    function bpUpdateHeaderControls() {
        if (bpIsNavPage()) {
            // En inicio/categorías: hamburguesa
            $('body').removeClass('bp-is-back-page');
            $('body').addClass('bp-is-nav-page');
        } else if ($('body').hasClass('single-product') || $('body').hasClass('woocommerce-checkout')) {
            // En producto único o checkout: flecha atrás
            $('body').removeClass('bp-is-nav-page');
            $('body').addClass('bp-is-back-page');
        } else {
            // En otras páginas: hamburguesa
            $('body').removeClass('bp-is-back-page');
            $('body').addClass('bp-is-nav-page');
        }
    }
    bpUpdateHeaderControls();

    $menuToggle.on('click', function(e) {
        e.stopPropagation();
        $userMenu.toggleClass('open');
        $(this).toggleClass('active');
        // X normal: alternar icono hamburguesa <-> X (Félix 11/08)
        var $icon = $(this).find('i');
        if ($(this).hasClass('active')) {
            $icon.removeClass('fa-bars').addClass('fa-times');
        } else {
            $icon.removeClass('fa-times').addClass('fa-bars');
        }
    });

    // Search overlay toggle
    $('.bp-search-toggle').on('click', function(e) {
        e.preventDefault();
        $('.bp-search-overlay').addClass('open');
        setTimeout(function() {
            $('.bp-search-overlay input[type="search"]').focus();
        }, 100);
    });
    
    $('.bp-search-close').on('click', function() {
        $('.bp-search-overlay').removeClass('open');
    });

    // Close on escape
    $(document).on('keyup', function(e) {
        if (e.key === 'Escape') {
            $('.bp-search-overlay').removeClass('open');
            $('.bp-user-nav-menu').removeClass('open');
            $('.bp-menu-toggle').removeClass('active');
            $('.bp-menu-toggle i').removeClass('fa-times').addClass('fa-bars');
        }
    });

    // Close menu when clicking outside
    $(document).on('click', function(e) {
        if (!$(e.target).closest('.bp-header-left').length) {
            $('.bp-user-nav-menu').removeClass('open');
            $('.bp-menu-toggle').removeClass('active');
            $('.bp-menu-toggle i').removeClass('fa-times').addClass('fa-bars');
        }
    });

    // ===== WISHLIST (Favoritos) con localStorage + servidor =====
    var wishlistKey = 'bp_wishlist';
    
    // Cargar wishlist: localStorage (todos) + servidor (logueados)
    function bpLoadWishlist() {
        var ids = [];
        // Guests: desde localStorage
        try {
            var local = JSON.parse(localStorage.getItem(wishlistKey));
            if (Array.isArray(local)) ids = local;
        } catch(e) {}
        // Logueados: desde el server (sobrescribe)
        if (bp_lz_ajax.wishlist && bp_lz_ajax.wishlist.length) {
            ids = bp_lz_ajax.wishlist;
        }
        return ids;
    }
    
    // Guardar wishlist
    function bpSaveWishlist(ids) {
        // 25/11/2026: en navegadores integrados (iOS/Android) localStorage puede
        // lanzar excepción; sin el try el resto del ready() se quedaba sin ejecutar.
        try { localStorage.setItem(wishlistKey, JSON.stringify(ids)); } catch (e) {}
    }
    
    // Marcar corazones en la página
    function bpMarkHearts(ids) {
        $('.bp-wishlist-btn').each(function() {
            var $icon = $(this).find('i');
            var pid = parseInt($(this).data('product-id'));
            if (ids.indexOf(pid) !== -1) {
                $icon.removeClass('far').addClass('fas').css('color', '#e74c3c');
            } else {
                $icon.removeClass('fas').addClass('far').css('color', '');
            }
        });
    }
    
    // Inicializar corazones al cargar
    bpMarkHearts(bpLoadWishlist());
    
    // Click en corazón
    $('.bp-wishlist-btn').on('click', function(e) {
        e.preventDefault();
        var $btn = $(this);
        var $icon = $btn.find('i');
        var productId = parseInt($btn.data('product-id'));
        var ids = bpLoadWishlist();
        var idx = ids.indexOf(productId);
        
        if (idx !== -1) {
            ids.splice(idx, 1);
        } else {
            ids.push(productId);
        }
        
        bpSaveWishlist(ids);
        bpMarkHearts(ids);
        
        // Sincronizar con servidor si está logueado
        if (bp_lz_ajax.user_id > 0) {
            $.post(bp_lz_ajax.ajax_url, {
                action: 'bp_toggle_wishlist',
                product_id: productId,
            });
        }
    });

    // Infinite scroll - Auto load on scroll
    var loadingMore = false;
    var $loadWrap = $('.bp-load-more-wrap');

    // Product image slider dots (bucle infinito: tras la ultima vuelve a la primera)
    $('.bp-slider').each(function() {
        var $slider = $(this);
        var $track  = $slider.find('.bp-slider-track');
        var $dots   = $slider.find('.bp-slider-dots');
        var $reales = $track.children('.bp-slide');
        var total   = $reales.length;

        if (total < 2) return;

        for (var i = 0; i < total; i++) {
            $dots.append('<span data-index="' + i + '"></span>');
        }
        $dots.find('span:first').addClass('active');

        // Copias sin tope: la ultima al principio y la primera al final
        $track.prepend($reales.last().clone().addClass('bp-clone').attr('aria-hidden', 'true'));
        $track.append($reales.first().clone().addClass('bp-clone').attr('aria-hidden', 'true'));
        $track.children('.bp-clone').find('img').attr('loading', 'lazy');

        var ancho = function() { return $track.outerWidth() || 0; };
        var saltando = false;

        // El desplazamiento suave del CSS estorba al recolocar el bucle: se controla desde JS
        $track.css('scroll-behavior', 'auto');

        var indiceReal = function() {
            var w = ancho();
            if (!w) return 0;
            var i = Math.round($track.scrollLeft() / w) - 1; // -1 por la copia inicial
            if (i < 0) i += total;
            if (i >= total) i -= total;
            return i;
        };
        var pintarPunto = function(i) {
            $dots.find('span').removeClass('active').eq(i).addClass('active');
        };
        // Salto instantaneo (sin animacion ni iman) para recolocar el bucle
        var recolocar = function(left) {
            saltando = true;
            $track.css('scroll-snap-type', 'none');
            $track.scrollLeft(left);
            window.requestAnimationFrame(function() {
                $track.css('scroll-snap-type', '');
                saltando = false;
            });
        };

        // 19/11/2026 (Félix): desplazamiento propio y mas corto (240 ms) para que el
        // cambio de foto sea agil pero siempre termine clavado en la siguiente.
        var DUR = 240;
        var desplazar = function(destino) {
            var inicio = $track.scrollLeft();
            var delta  = destino - inicio;
            if (!delta) { return; }
            $track.css('scroll-snap-type', 'none');
            var t0 = null;
            var paso = function(t) {
                if (t0 === null) { t0 = t; }
                var p = (t - t0) / DUR;
                if (p > 1) { p = 1; }
                var e = 1 - Math.pow(1 - p, 3);   // easeOutCubic
                $track.scrollLeft(inicio + delta * e);
                if (p < 1) {
                    window.requestAnimationFrame(paso);
                } else {
                    $track.scrollLeft(destino);
                    $track.css('scroll-snap-type', '');
                }
            };
            window.requestAnimationFrame(paso);
        };

        // Arrancar en el primer slide real (la copia de la ultima queda detras)
        if (ancho()) { $track.scrollLeft(ancho()); }

        $track.on('scroll', function() {
            var w = ancho();
            if (!w) return;
            if (!saltando) {
                var pos = $track.scrollLeft();
                // Solo se recoloca al llegar al tope (la copia llena la vista), nunca a mitad de slide
                if (pos <= 1) {
                    recolocar(pos + total * w);          // antes de la primera: salta a la ultima
                } else if (pos >= (total + 1) * w - 1) {
                    recolocar(pos - total * w);          // pasada la ultima: vuelve a la primera
                }
            }
            pintarPunto(indiceReal());
        });

        $dots.on('click', 'span', function() {
            var idx = parseInt($(this).data('index'), 10) || 0;
            var destino = (idx + 1) * ancho();
            saltando = true;
            desplazar(destino);
            window.setTimeout(function() { saltando = false; }, DUR + 40);
        });

        // 29/10/2026: flechas anterior/siguiente. Mismo bucle que el arrastre:
        // en la ultima, "siguiente" pinta la copia de la primera y se recoloca.
        $slider.addClass('bp-nav-on');
        var irA = function(i) {
            var w = ancho();
            if (!w) return;
            saltando = true;
            var destino = (i + 1) * w;
            desplazar(destino);
            window.setTimeout(function() {
                saltando = false;
                var w2 = ancho(), pos = $track.scrollLeft();
                if (!w2) return;
                if (pos <= 1) {
                    recolocar(pos + total * w2);
                } else if (pos >= (total + 1) * w2 - 1) {
                    recolocar(pos - total * w2);
                }
                pintarPunto(indiceReal());
            }, DUR + 40);
        };
        $slider.on('click', '.bp-slider-prev', function(e) { e.preventDefault(); irA(indiceReal() - 1); });
        $slider.on('click', '.bp-slider-next', function(e) { e.preventDefault(); irA(indiceReal() + 1); });

        // 17/11/2026: scroll = UNA foto por gesto (antes el desplazamiento nativo
        // barria varias fotos de golpe con un solo swipe/gesto de trackpad).
        var bloqueoGesto = false;
        var pasoUnico = function(dir) {
            if (bloqueoGesto) return;
            bloqueoGesto = true;
            irA(indiceReal() + dir);
            window.setTimeout(function() { bloqueoGesto = false; }, DUR + 80);
        };

        // Rueda horizontal (trackpad): un slide por gesto. La rueda vertical
        // no se secuestra: sigue moviendo la pagina.
        if ($slider[0] && $slider[0].addEventListener) {
            $slider[0].addEventListener('wheel', function(e) {
                var dx = e.deltaX || 0, dy = e.deltaY || 0;
                if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < 2) return;
                e.preventDefault();
                pasoUnico(dx > 0 ? 1 : -1);
            }, { passive: false });
        }

        // Tactil: se anula el arrastre nativo y se pasa exactamente una foto por swipe
        var tIniX = 0, tIniY = 0, tEje = 0;
        if ($slider[0] && $slider[0].addEventListener) {
            $slider[0].addEventListener('touchstart', function(e) {
                if (e.touches.length !== 1) { tEje = 'y'; return; }
                tIniX = e.touches[0].clientX; tIniY = e.touches[0].clientY; tEje = 0;
            }, { passive: true });
            $slider[0].addEventListener('touchmove', function(e) {
                if (e.touches.length !== 1) return;
                var dx = e.touches[0].clientX - tIniX;
                var dy = e.touches[0].clientY - tIniY;
                if (!tEje && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
                    tEje = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                }
                if (tEje === 'x') e.preventDefault();
            }, { passive: false });
            $slider[0].addEventListener('touchend', function(e) {
                if (tEje !== 'x') { tEje = 0; return; }
                var t = e.changedTouches && e.changedTouches[0];
                tEje = 0;
                if (!t) return;
                var dx = t.clientX - tIniX;
                if (Math.abs(dx) > 30) pasoUnico(dx < 0 ? 1 : -1);
            }, { passive: true });
        }

        // Arrastre con raton (en el documento, para poder salir del recuadro y dar la vuelta)
        var isDown = false, lastX = 0;
        var ns = '.bpDrag' + $('.bp-slider').index($slider);
        $slider.on('mousedown', function(e) {
            isDown = true;
            lastX = e.pageX;
            $slider.addClass('bp-dragging');
            $track.css('scroll-snap-type', 'none');
            e.preventDefault();
        });
        $(document).on('mousemove' + ns, function(e) {
            if (!isDown) return;
            var dx = e.pageX - lastX;
            lastX = e.pageX;
            $track.scrollLeft($track.scrollLeft() - dx * 1.5);
        });
        $(document).on('mouseup' + ns + ' mouseleave' + ns, function() {
            if (!isDown) return;
            isDown = false;
            $slider.removeClass('bp-dragging');
            $track.css('scroll-snap-type', '');
        });

        // Al cambiar el tamano de la ventana, mantener el slide actual alineado
        $(window).on('resize', function() {
            var w = ancho();
            if (w) { $track.scrollLeft((indiceReal() + 1) * w); }
        });
    });

    // Password visibility toggle (ojo en login/register)
$(document).on('click', '.bp-toggle-password', function() {
    var $btn = $(this);
    var $input = $btn.closest('.bp-password-wrap').find('input');
    var type = $input.attr('type');
    if (type === 'password') {
        $input.attr('type', 'text');
        $btn.html('<i class="fas fa-eye-slash"></i>').attr('aria-label', 'Ocultar contraseña').addClass('visible');
    } else {
        $input.attr('type', 'password');
        $btn.html('<i class="fas fa-eye"></i>').attr('aria-label', 'Mostrar contraseña').removeClass('visible');
    }
});

// ===== PRECIO DE LA VARIACIÓN EN LA FICHA (inmediato) =====
// WooCommerce 11.x retrasa a propósito 300 ms el evento `show_variation`
// (add-to-cart-variation.js: "Add a delay ... screen readers"), así que el precio
// se quedaba ~300 ms con el valor anterior. Aquí se pinta en el MISMO tick del
// `change`, leyendo la variación del JSON embebido (data-product_variations) y
// usando su `price_html`, que es EXACTAMENTE el HTML formateado por WooCommerce
// (38€, no 38,00€). Antes había dos escrituras distintas (esta y la del plugin
// con toFixed(2)) y se veía el precio cambiar dos veces.
function bpPintarPrecioVariacion(variation) {
    var $dest = $('#bp-single-price');
    if (!$dest.length) return false;
    var priceHtml = (variation && variation.price_html) ? variation.price_html : '';
    if (!priceHtml) return false;
    var $wrap = $('<div>').html(priceHtml);
    var $del = $wrap.find('del .woocommerce-Price-amount').first();
    var $ins = $wrap.find('ins .woocommerce-Price-amount').first();
    if (!$ins.length) $ins = $wrap.find('.woocommerce-Price-amount').not($del).first();
    if (!$ins.length) return false;
    var html = '';
    if ($del.length) html += '<span class="bp-price-original">' + $del.prop('outerHTML') + '</span> ';
    html += '<span class="bp-price-sale">' + $ins.prop('outerHTML') + '</span>';
    if ($dest.html() !== html) $dest.html(html); // sin escritura si ya es el mismo HTML
    return true;
}
window.bpPintarPrecioVariacion = bpPintarPrecioVariacion; // el plugin la reutiliza

// Variación que corresponde a la selección actual (o null si está incompleta)
function bpVariacionSeleccionada($form) {
    var raw = $form.attr('data-product_variations');
    if (!raw) return null;
    var variaciones;
    try { variaciones = JSON.parse(raw); } catch (e) { return null; }
    if (!variaciones || !variaciones.length) return null;
    var buscados = {}, completo = true;
    $form.find('.bp-variation-select').each(function () {
        var val = $(this).val();
        var nombre = $(this).attr('name') || $(this).data('attribute_name');
        if (!val) { completo = false; return; }
        buscados[nombre] = val;
    });
    if (!completo) return null;
    for (var i = 0; i < variaciones.length; i++) {
        var attrs = variaciones[i].attributes || {}, ok = true;
        for (var k in buscados) {
            if (attrs[k] !== buscados[k]) { ok = false; break; }
        }
        if (ok) return variaciones[i];
    }
    return null;
}

var bpPrecioInicial = null;
$(function () {
    bpPrecioInicial = $('#bp-single-price').html();
});

$(document).on('change', '.bp-variation-select', function () {
    var $form = $(this).closest('.variations_form');
    if (!$form.length) return;
    var variacion = bpVariacionSeleccionada($form);
    if (variacion) bpPintarPrecioVariacion(variacion);
});

// Selección incompleta → volver al precio con el que se cargó la ficha
$(document).on('hide_variation reset_data', '.variations_form', function () {
    var $dest = $('#bp-single-price');
    if (bpPrecioInicial && $dest.length && $dest.html() !== bpPrecioInicial) $dest.html(bpPrecioInicial);
});

// ===== Sticky nav on scroll
    var $nav = $('.bp-nav');
    $(window).on('scroll', function() {
        var scrollTop = $(window).scrollTop();
        var headerHeight = $('.bp-header').outerHeight() || 0;
        
        // Activar cuando se ha scrolleado pasado el header
        if (scrollTop > headerHeight) {
            $nav.addClass('bp-nav-sticky');
        } else {
            $nav.removeClass('bp-nav-sticky');
        }

        // Infinite scroll
        if ($loadWrap.length && !loadingMore) {
            var wrapTop = $loadWrap.offset().top;
            var scrollBottom = scrollTop + $(window).height();
            if (scrollBottom >= wrapTop - 200) {
                loadingMore = true;
                loadMoreProducts();
            }
        }
    });

    function loadMoreProducts() {
        // FIX 22/10 (Felix): carga por DESPLAZAMIENTO (lo que ya hay en pantalla) con el
        // mismo tamano de pagina que el archivo. Antes pedia la pagina 2 con 10 elementos
        // mientras el archivo mostraba 30 → los bonos salian repetidos.
        var $wrap = $('.bp-load-more-wrap');
        if (!$wrap.length) { loadingMore = false; return; }
        var $grid = $('.bp-products-grid');
        var perPage = parseInt($wrap.data('per-page'), 10) || 30;
        var total = parseInt($wrap.data('total'), 10) || 0;
        var offset = $grid.children('li.product').length;
        var category = $wrap.data('category') || '';

        if (total && offset >= total) { $wrap.remove(); loadingMore = false; return; }

        $('.bp-load-more-spinner').show();

        $.post(bp_lz_ajax.ajax_url, {
            action: 'bp_load_more',
            offset: offset,
            per_page: perPage,
            category: category
        }, function(data) {
            $('.bp-load-more-spinner').hide();
            if (!data) { $wrap.remove(); return; }

            var anadidos = 0;
            $('<div>').append(data).find('li.product').each(function() {
                var m = ($(this).attr('class') || '').match(/post-(\d+)/);
                if (m && $grid.children('li.product.post-' + m[1]).length) return; // ya estaba
                $grid.append(this);
                anadidos++;
            });

            if (anadidos === 0 || anadidos < perPage || (total && $grid.children('li.product').length >= total)) {
                $wrap.remove();
                loadingMore = false;
            } else {
                loadingMore = false;
                $(window).trigger('scroll');
            }
        }).fail(function() {
            $('.bp-load-more-spinner').hide();
            loadingMore = false;
        });
    }

    // ===== CUPÓN COLAPSIBLE (checkout) =====
    $(document.body).on('click', '.bp-coupon-toggle', function() {
        $(this).closest('.bp-checkout-coupon-wrap').find('.bp-coupon-body').slideToggle(250);
        $(this).closest('.bp-checkout-coupon-wrap').toggleClass('is-open');
    });
    $(document.body).on('click', '.bp-coupon-apply', function() {
        var code = $('#coupon_code').val();
        if (code) {
            var url = window.location.origin + '/?wc-ajax=apply_coupon';
            var data = new URLSearchParams();
            data.append('coupon_code', code);
            data.append('security', (bp_lz_ajax && bp_lz_ajax.coupon_nonce) || '');
            fetch(url, { method: 'POST', body: data }).then(function() {
                $(document.body).trigger('update_checkout');
            });
        }
    });

    // ===== Override WooCommerce checkout login scroll — quita scroll al hacer login =====
setTimeout(function() {
    if (!window._bp_login_override) {
        window._bp_login_override = true;
        $(document.body).off('click', 'a.showlogin');
        $(document.body).on('click', 'a.showlogin', function(e) {
            $('form.login, form.woocommerce-form--login').slideToggle({ duration: 400 });
            return false;
        });
    }
}, 500);

    // ===== CONDICIONES (single product) — 08/09: texto normal, sin toggle =====
});
