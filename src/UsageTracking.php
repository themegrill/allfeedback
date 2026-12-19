<?php
/**
 * Usage tracking preferences and payload.
 *
 * @package AllFeedback
 * @since   1.3.0
 */

declare(strict_types=1);

namespace AllFeedback;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

use AllFeedback\Core\Settings\SettingsManager;
use ThemeGrillSDK\Common\ModuleFactory;

/**
 * Adds aggregate counts and settings to the SDK request. The SDK also
 * includes the site URL, environment, and license status.
 *
 * @since 1.3.0
 */
class UsageTracking {

	/**
	 * SDK product key (the plugin folder name, dashes as underscores).
	 */
	private const PRODUCT_KEY = 'allfeedback';

	/**
	 * Constructor.
	 *
	 * @param SettingsManager $settings Plugin settings.
	 */
	public function __construct( private readonly SettingsManager $settings ) {}

	/**
	 * Hook into the SDK Logger.
	 *
	 * @return void
	 */
	public function boot(): void {
		// Only AllFeedback Pro changes our default. The SDK otherwise enables
		// usage sharing when any licensed ThemeGrill product is installed.
		add_filter(
			'default_option_allfeedback_logger_flag',
			static function ( $fallback ) {
				// Preserve WordPress's missing-option sentinel and the SDK notice check.
				if ( ! in_array( $fallback, [ 'yes', 'no' ], true ) ) {
					return $fallback;
				}
				return apply_filters( 'allfeedback_is_premium', false ) ? 'yes' : 'no';
			}
		);
		add_action( 'add_option_allfeedback_logger_flag', [ $this, 'syncSchedule' ], 10, 0 );
		add_action( 'update_option_allfeedback_logger_flag', [ $this, 'syncSchedule' ], 10, 0 );
		add_filter( 'allfeedback_logger_heading', static fn() => __( 'Help improve AllFeedback by sharing your site URL, active plugins, theme, versions, license status, setup choices, settings and usage counts with ThemeGrill. Survey content and responses are excluded.', 'allfeedback' ) );
		add_filter( self::PRODUCT_KEY . '_logger_data', [ $this, 'buildPayload' ] );
	}

	/**
	 * The wizard and settings save after the SDK's wp_loaded scheduling pass.
	 */
	public function syncSchedule(): void {
		$hook   = self::PRODUCT_KEY . '_log_activity';
		$logger = class_exists( ModuleFactory::class ) ? ModuleFactory::get_module( self::PRODUCT_KEY, 'logger' ) : null;

		if ( ! $this->settings->hasUsageTrackingOptIn() ) {
			wp_clear_scheduled_hook( $hook );
			if ( $logger ) {
				remove_action( $hook, [ $logger, 'send_log' ] );
			}
		} elseif ( is_callable( [ $logger, 'setup_actions' ] ) ) {
			$logger->setup_actions();
		}
	}

	/**
	 * Build the tracking payload.
	 *
	 * @param  mixed $data Incoming payload.
	 * @return array
	 */
	public function buildPayload( $data ): array {
		global $wpdb;

		$data = is_array( $data ) ? $data : [];

		if ( null === $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $wpdb->prefix . 'af_surveys' ) ) ) {
			return $data;
		}

		return [
			'php_version'     => PHP_VERSION,
			'wizard'          => $this->wizardChoices(),
			'is_premium'      => (bool) apply_filters( 'allfeedback_is_premium', false ),
			'active_features' => array_values( array_unique( array_map( 'strval', (array) apply_filters( 'allfeedback_active_features', [] ) ) ) ),
			'counts'          => [
				'surveys_total'      => $this->countAll( 'af_surveys' ),
				'surveys_published'  => $this->countByStatus( 'af_surveys', 'published' ),
				'surveys_draft'      => $this->countByStatus( 'af_surveys', 'draft' ),
				'responses_total'    => $this->countAll( 'af_responses' ),
				'responses_last_30d' => $this->countSince( 'af_responses', 30 ),
				'sessions_total'     => $this->countAll( 'af_survey_sessions' ),
			],
			'settings'        => [
				'widget_position'      => (string) $this->settings->get( 'general.widget.position' ),
				'widget_trigger'       => (string) $this->settings->get( 'general.widget.trigger' ),
				'show_on_mobile'       => (bool) $this->settings->get( 'general.widget.show_on_mobile' ),
				'admin_emails'         => (bool) $this->settings->get( 'email.notifications.admin_enabled' ),
				'respondent_emails'    => (bool) $this->settings->get( 'email.notifications.respondent_enabled' ),
				'require_consent'      => (bool) $this->settings->get( 'advanced.privacy.require_consent' ),
				'disable_user_details' => (bool) $this->settings->get( 'advanced.privacy.disable_user_details' ),
				'logging_enabled'      => (bool) $this->settings->get( 'advanced.logging.enabled' ),
				'delete_on_uninstall'  => (bool) $this->settings->get( 'advanced.plugin.delete_on_uninstall' ),
			],
		];
	}

	/**
	 * Only report non-personal choices. Older wizards did not record skips.
	 */
	private function wizardChoices(): array {
		$wizard = (array) get_option( '_allfeedback_wizard_data', [] );

		return [
			'skipped'     => $wizard['skipped'] ?? null,
			'template'    => $wizard['template'] ?? null,
			'position'    => $wizard['position'] ?? null,
			'brand_color' => $wizard['brand_color'] ?? null,
		];
	}

	/**
	 * Count every row in a plugin table.
	 *
	 * @param  string $table Table name without the WordPress prefix.
	 * @return int
	 */
	private function countAll( string $table ): int {
		global $wpdb;

		return (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i', $wpdb->prefix . $table ) );
	}

	/**
	 * Count rows in a plugin table with a given status.
	 *
	 * @param  string $table  Table name without the WordPress prefix.
	 * @param  string $status Status value.
	 * @return int
	 */
	private function countByStatus( string $table, string $status ): int {
		global $wpdb;

		return (int) $wpdb->get_var(
			$wpdb->prepare( 'SELECT COUNT(*) FROM %i WHERE status = %s', $wpdb->prefix . $table, $status )
		);
	}

	/**
	 * Count rows created in the last few days.
	 *
	 * @param  string $table Table name without the WordPress prefix.
	 * @param  int    $days  Number of days to look back.
	 * @return int
	 */
	private function countSince( string $table, int $days ): int {
		global $wpdb;

		return (int) $wpdb->get_var(
			$wpdb->prepare(
				'SELECT COUNT(*) FROM %i WHERE created_at >= %s',
				$wpdb->prefix . $table,
				gmdate( 'Y-m-d H:i:s', time() - $days * DAY_IN_SECONDS )
			)
		);
	}
}
