<?php
/**
 * Anonymous usage tracking payload.
 *
 * @package AllFeedback
 * @since   1.3.0
 */

declare(strict_types=1);

namespace AllFeedback;

defined( 'ABSPATH' ) || exit;

// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

use AllFeedback\Core\Settings\SettingsManager;

/**
 * Fills the SDK Logger's `allfeedback_logger_data` filter with aggregate,
 * anonymous counts. The SDK handles the opt-in, the schedule and the request;
 * this class only builds the payload. No survey content, answers, emails or
 * IP data are ever included.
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
		add_filter( self::PRODUCT_KEY . '_logger_data', [ $this, 'buildPayload' ] );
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
