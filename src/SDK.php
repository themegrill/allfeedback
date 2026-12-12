<?php
/**
 * ThemeGrill SDK registration.
 *
 * @package AllFeedback
 * @since   1.3.0
 */

declare(strict_types=1);

namespace AllFeedback;

defined( 'ABSPATH' ) || exit;

use AllFeedback\Core\Constants;

/**
 * Registers AllFeedback with the ThemeGrill SDK, which then handles the
 * usage-tracking opt-in, uninstall feedback and announcements for it.
 *
 * @since 1.3.0
 */
class SDK {

	/**
	 * Hook into the SDK's product list.
	 *
	 * @return void
	 */
	public function boot(): void {
		add_filter( 'themegrill_sdk_products', [ $this, 'addProduct' ] );
	}

	/**
	 * Add this plugin's main file to the SDK's product list.
	 *
	 * @param  mixed $products Main files of registered products.
	 * @return array
	 */
	public function addProduct( $products ): array {
		$products   = (array) $products;
		$products[] = Constants::pluginFile();

		return $products;
	}
}
