<?php
/**
 * Checkout login form
 *
 * @see https://woocommerce.com/document/template-structure/
 * @package WooCommerce\Templates
 * @version 10.0.0
 */
defined( 'ABSPATH' ) || exit;

$registration_at_checkout   = WC_Checkout::instance()->is_registration_enabled();
$login_reminder_at_checkout = 'yes' === get_option( 'woocommerce_enable_checkout_login_reminder' );

if ( is_user_logged_in() ) {
	return;
}

if ( $login_reminder_at_checkout ) : ?>
<!-- ═══ AVISO: edita este bloque ═══ -->
<div class="woocommerce-form-login-toggle">
	<div class="woocommerce-info" role="status">
		<b style="font-size: .85rem; color: #000000;">¿Ya eres usuario?</b> <a href="#" class="showlogin">Haz clic aquí para acceder</a>
	</div>


<?php if ( $registration_at_checkout || $login_reminder_at_checkout ) :
	$show_form = isset( $_POST['login'] );
?>
<!-- ═══ FORMULARIO LOGIN: edita este bloque ═══ -->
<form class="woocommerce-form woocommerce-form-login login" method="post" style="<?php echo $show_form ? '' : 'display:none;'; ?>">

	<p class="form-row form-row-first">
		<label for="username">Usuario o email&nbsp;<span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Obligatorio</span></label>
		<input type="text" class="input-text" name="username" id="username" autocomplete="username" required aria-required="true" />
	</p>
	<p class="form-row form-row-last">
		<label for="password">Contraseña&nbsp;<span class="required" aria-hidden="true">*</span><span class="screen-reader-text">Obligatorio</span></label>
		<input class="input-text woocommerce-Input" type="password" name="password" id="password" autocomplete="current-password" required aria-required="true" />
	</p>
	<div class="clear"></div>

	<p class="form-row">
		<?php wp_nonce_field( 'woocommerce-login', 'woocommerce-login-nonce' ); ?>
		<input type="hidden" name="redirect" value="<?php echo esc_url( wc_get_checkout_url() ); ?>" />
		<button type="submit" class="woocommerce-button button woocommerce-form-login__submit" name="login" value="Acceder">Acceder</button>
	</p>
	
	<div class="frmFooterLogin">
		<p class="rememberme">
			<label class="woocommerce-form__label woocommerce-form__label-for-checkbox woocommerce-form-login__rememberme">
				<input class="woocommerce-form__input woocommerce-form__input-checkbox" name="rememberme" type="checkbox" id="rememberme" value="forever" />
				<span>Recuérdame</span>
			</label>
		</p>
		<p class="lost_password">
			<a href="<?php echo esc_url( wp_lostpassword_url() ); ?>">¿Olvidaste tu contraseña?</a>
		</p>
	</div>
	
	<div class="clear"></div>

	<!-- BOTONES SOCIAL LOGIN -->
	<div class="bp-social-login">
		<?php
		$google_id = bp_get_setting('google_client_id', '');
		$apple_id  = bp_get_setting('apple_client_id', '');
		if ($google_id || $apple_id) : ?>
		<div class="bp-social-buttons">
			<?php if ($google_id) : ?>
			<a href="<?php echo esc_url(home_url('/auth/google/')); ?>" class="bp-social-btn bp-social-btn--google">
				<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.77.87 7.35 2.56 10.56l7.97-5.97z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 5.97C6.51 42.62 14.62 48 24 48z"/><path fill="none" d="M0 0h48v48H0z"/></svg>
				Iniciar con Google
			</a>
			<?php endif; ?>
			<?php if ($apple_id) : ?>
			<a href="<?php echo esc_url(home_url('/auth/apple/')); ?>" class="bp-social-btn bp-social-btn--apple">
				<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15.75c-.66 0-1.27-.12-1.85-.35A5.007 5.007 0 0 0 7.25 7.4v.85c.93.69 1.54 1.77 1.54 3 0 .59-.13 1.14-.35 1.65.59.95 1.54 1.61 2.66 1.82v1.03zm4.91-1.21c-.47.68-1.14 1.27-1.91 1.21v-1.03c.8-.2 1.5-.74 2-1.46-.28-.52-.44-1.1-.44-1.71v-.85c.75.21 1.28.78 1.28 1.49v.07c0 1-.46 1.89-1.17 2.48l.24.8z" fill="#000"/></svg>
				Iniciar con Apple
			</a>
			<?php endif; ?>
		</div>
		<?php endif; ?>
	</div>

</form>
<?php endif; ?>
	
	
	</div>
<?php endif; ?>