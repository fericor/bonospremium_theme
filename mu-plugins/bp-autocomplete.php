<?php
/**
 * Plugin Name: BP Autocompletado del buscador
 * Description: Autocompletado AJAX del buscador del header.
 * Version: 1.0
 * Author: BonosPremium
 */

if (!defined('ABSPATH')) { exit; }

define('BP_AC_DIR', __DIR__ . '/bp-autocomplete');
define('BP_AC_URL', content_url('mu-plugins/bp-autocomplete'));

/* ---------- Assets ---------- */
add_action('wp_enqueue_scripts', function () {
    $css = BP_AC_DIR . '/search-autocomplete.css';
    $js  = BP_AC_DIR . '/search-autocomplete.js';
    if (!file_exists($js)) { return; }
    wp_enqueue_style('bp-autocomplete', BP_AC_URL . '/search-autocomplete.css', array(), file_exists($css) ? filemtime($css) : '1.0');
    wp_enqueue_script('bp-autocomplete', BP_AC_URL . '/search-autocomplete.js', array(), filemtime($js), true);
    wp_localize_script('bp-autocomplete', 'bpAC', array(
        'url'   => admin_url('admin-ajax.php'),
        'min'   => 2,
        'nores'  => 'Sin resultados para',
        'err'    => 'No se pudo buscar, inténtalo de nuevo',
        'uno'    => '1 resultado',
        'varios' => 'resultados',
        'para'   => 'para',
    ));
}, 99);

/* ---------- Endpoint ---------- */
add_action('wp_ajax_bp_autocomplete', 'bp_ac_sugerencias');
add_action('wp_ajax_nopriv_bp_autocomplete', 'bp_ac_sugerencias');

function bp_ac_precio_ficha($producto) {
    if (!function_exists('bp_resolver_precio_loop')) {
        return preg_replace('/<span class="screen-reader-text">.*?<\/span>/s', '', $producto->get_price_html());
    }

    $precios = bp_resolver_precio_loop($producto);
    $precio = $precios['sale'];
    if ((float) $precio <= 0) {
        $precio = $producto->get_price();
    }
    if ($precio === '' || $precio === null) {
        return '';
    }

    $regular = $precios['regular'];
    if ((float) $regular > 0 && $regular != $precio) {
        return '<del>' . wc_price($regular) . '</del> <ins>' . wc_price($precio) . '</ins>';
    }

    return wc_price($precio);
}

function bp_ac_enviar_resultados($respuesta, $q) {
    foreach ($respuesta['items'] as $indice => $item) {
        $producto = wc_get_product($item['id']);
        if (!$producto || !$producto->is_visible()) {
            unset($respuesta['items'][$indice]);
            continue;
        }

        $respuesta['items'][$indice]['p'] = wp_kses_post(bp_ac_precio_ficha($producto));
        unset($respuesta['items'][$indice]['id']);
    }
    $respuesta['items'] = array_values($respuesta['items']);
    $respuesta['q'] = $q;
    wp_send_json_success($respuesta);
}

function bp_ac_sugerencias() {
    $q = isset($_REQUEST['q']) ? sanitize_text_field(wp_unslash($_REQUEST['q'])) : '';
    $q = trim(preg_replace('/\s+/', ' ', $q));

    if (function_exists('mb_strlen') ? mb_strlen($q) < 2 : strlen($q) < 2) {
        wp_send_json_success(array('items' => array(), 'total' => 0, 'q' => $q));
    }
    if (!class_exists('WooCommerce')) {
        wp_send_json_success(array('items' => array(), 'total' => 0, 'q' => $q));
    }

    // Guarda los resultados, pero calcula el precio actual en cada búsqueda.
    $clave = 'bp_ac_v2_' . md5(mb_strtolower($q));
    $cache = get_transient($clave);
    if (is_array($cache) && isset($cache['items'])) {
        bp_ac_enviar_resultados($cache, $q);
    }

    global $wpdb;

    // 1) Primero los bonos cuyo TITULO contiene el termino (la busqueda nativa de
    //    WordPress mira tambien contenido y descripcion: "spa" devolvia "Desayuno
    //    en Libreria 8 y 1/2" porque la descripcion llevaba "espacio").
    $like = '%' . $wpdb->esc_like($q) . '%';
    $ids  = $wpdb->get_col($wpdb->prepare(
        "SELECT ID FROM {$wpdb->posts}
          WHERE post_type = 'product' AND post_status = 'publish' AND post_title LIKE %s
          ORDER BY (post_title LIKE %s) DESC, CHAR_LENGTH(post_title) ASC
          LIMIT 40",
        $like,
        $wpdb->esc_like($q) . '%'
    ));

    // 2) Si no se llenan los 8 huecos, se completa con la busqueda nativa
    $ids = array_map('intval', (array) $ids);
    if (count($ids) < 8) {
        $relleno = get_posts(array(
            'post_type'           => 'product',
            'post_status'         => 'publish',
            'posts_per_page'      => 16,
            's'                   => $q,
            'orderby'             => 'relevance',
            'fields'              => 'ids',
            'post__not_in'        => $ids ? $ids : array(0),
            'ignore_sticky_posts' => true,
            'no_found_rows'       => true,
            'tax_query'           => array(array(
                'taxonomy' => 'product_visibility',
                'field'    => 'name',
                'terms'    => array('exclude-from-catalog', 'exclude-from-search'),
                'operator' => 'NOT IN',
            )),
        ));
        $ids = array_merge($ids, array_map('intval', (array) $relleno));
    }

    $items = array();
    foreach ($ids as $id) {
        $producto = wc_get_product($id);
        if (!$producto || !$producto->is_visible()) { continue; }
        $img = get_the_post_thumbnail_url($id, 'thumbnail');
        if (!$img) { $img = wc_placeholder_img_src('thumbnail'); }
        $items[] = array(
            'id' => $id,
            't' => wp_strip_all_tags(get_the_title($id)),
            'u' => get_permalink($id),
            'i' => $img,
        );
        if (count($items) >= 8) { break; }
    }

    // Total real de la busqueda (para el pie del desplegable)
    $total = 0;
    $cuenta = new WP_Query(array(
        'post_type'           => 'product',
        'post_status'         => 'publish',
        'posts_per_page'      => 1,
        's'                   => $q,
        'fields'              => 'ids',
        'ignore_sticky_posts' => true,
        'tax_query'           => array(array(
            'taxonomy' => 'product_visibility',
            'field'    => 'name',
            'terms'    => array('exclude-from-catalog', 'exclude-from-search'),
            'operator' => 'NOT IN',
        )),
    ));
    $total = (int) $cuenta->found_posts;
    // Si la busqueda nativa no encuentra nada pero si el titulo, contamos los items
    if ($total < count($items)) { $total = count($items); }

    $respuesta = array('items' => $items, 'total' => $total);
    set_transient($clave, $respuesta, 5 * MINUTE_IN_SECONDS);
    bp_ac_enviar_resultados($respuesta, $q);
}
