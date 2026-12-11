<?php
/**
 * Survey audience (logged-in / logged-out) check.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */

declare(strict_types=1);

namespace AllFeedback\Frontend;

defined( 'ABSPATH' ) || exit;

/**
 * Decides whether the current visitor is in a survey's audience.
 *
 * The audience is the survey's `user_state` setting: `all`, `logged_in` or
 * `logged_out`. It is checked on the server, where the login cookie is known,
 * so cached page HTML cannot make it wrong.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */
final class Audience {

	/**
	 * Return the survey's audience: `all`, `logged_in` or `logged_out`.
	 *
	 * @param  array<string, mixed> $settings `Survey::getSettings()` array.
	 * @return string
	 * @since  1.2.1
	 */
	public static function of( array $settings ): string {
		$audience = (string) ( $settings['user_state'] ?? 'all' );

		return in_array( $audience, [ 'logged_in', 'logged_out' ], true ) ? $audience : 'all';
	}

	/**
	 * Return true if the current visitor is in the survey's audience.
	 *
	 * @param  array<string, mixed> $settings `Survey::getSettings()` array.
	 * @return bool
	 * @since  1.2.1
	 */
	public static function allows( array $settings ): bool {
		$audience = self::of( $settings );

		if ( $audience === 'all' ) {
			return true;
		}

		return ( $audience === 'logged_in' ) === is_user_logged_in();
	}
}
