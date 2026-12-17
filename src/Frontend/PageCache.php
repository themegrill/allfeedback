<?php
/**
 * Page cache purge after a live survey changes.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */

declare(strict_types=1);

namespace AllFeedback\Frontend;

defined( 'ABSPATH' ) || exit;

use AllFeedback\Domain\Survey\Survey;
use AllFeedback\Domain\Survey\SurveyStatus;

/**
 * Clears cached pages once a live survey changes, so they stop serving its old questions.
 *
 * Pages carry the survey's questions in their HTML (see EmbedMarkup). The
 * builder autosaves on every edit, so the purge waits a minute and runs once
 * for all edits in that window.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */
final class PageCache {

	/**
	 * Cron hook that runs the purge.
	 *
	 * @since 1.2.1
	 */
	public const PURGE_HOOK = 'allfeedback_purge_page_cache';

	/**
	 * Seconds to wait after an edit before purging.
	 *
	 * @since 1.2.1
	 */
	private const DELAY = 60;

	/**
	 * Option holding the add-on features that were active on the last request.
	 *
	 * @since 1.3.2
	 */
	private const FEATURES_OPTION = 'allfeedback_active_features_seen';

	/**
	 * Schedule a purge when a survey that is or was published changes.
	 *
	 * Hooked to `allfeedback_survey_updated`.
	 *
	 * @param  Survey            $survey          Survey after the change.
	 * @param  SurveyStatus|null $previous_status Status before the change, when known.
	 * @return void
	 * @since  1.2.1
	 */
	public static function onSurveyUpdated( Survey $survey, ?SurveyStatus $previous_status = null ): void {
		$was_published = $previous_status !== null && $previous_status->isPublished();

		if ( ! $survey->getStatus()->isPublished() && ! $was_published ) {
			return;
		}

		/**
		 * Filters whether AllFeedback clears the page cache after a published survey changes.
		 *
		 * @since 1.2.1
		 *
		 * @param bool   $purge  True to purge.
		 * @param Survey $survey Survey that changed.
		 */
		if ( ! apply_filters( 'allfeedback_purge_page_cache_on_save', true, $survey ) ) {
			return;
		}

		if ( ! wp_next_scheduled( self::PURGE_HOOK ) ) {
			wp_schedule_single_event( time() + self::DELAY, self::PURGE_HOOK );
		}
	}

	/**
	 * Purge right away when the active add-on features change, e.g. a Pro license
	 * is lost or restored, or Pro is turned on or off. That pauses or resumes
	 * surveys without saving them, so onSurveyUpdated() never runs.
	 *
	 * Hooked to `wp_loaded`, after add-ons register their features.
	 *
	 * @return void
	 * @since  1.3.2
	 */
	public static function onFeaturesMaybeChanged(): void {
		$features = array_unique( array_map( 'strval', (array) apply_filters( 'allfeedback_active_features', [] ) ) );
		sort( $features );
		$current = implode( ',', $features );

		$seen = get_option( self::FEATURES_OPTION, null );
		if ( $seen === $current ) {
			return;
		}

		update_option( self::FEATURES_OPTION, $current, true );

		// First run: nothing to compare with yet.
		if ( null === $seen ) {
			return;
		}

		/**
		 * Filters whether AllFeedback clears the page cache when the active add-on features change.
		 *
		 * @since 1.3.2
		 *
		 * @param bool   $purge   True to purge.
		 * @param string $current Active feature ids, sorted and comma-separated.
		 * @param string $seen    The ids from before the change.
		 */
		if ( apply_filters( 'allfeedback_purge_page_cache_on_features_change', true, $current, (string) $seen ) ) {
			self::purge();
		}
	}

	/**
	 * Clear the page cache of the caching plugins we know.
	 *
	 * @return void
	 * @since  1.2.1
	 */
	public static function purge(): void {
		if ( function_exists( 'rocket_clean_domain' ) ) {
			rocket_clean_domain();
		}
		if ( function_exists( 'w3tc_flush_all' ) ) {
			w3tc_flush_all();
		}
		if ( function_exists( 'wp_cache_clear_cache' ) ) {
			wp_cache_clear_cache();
		}
		do_action( 'litespeed_purge_all' ); // phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- LiteSpeed Cache's own purge hook.
		self::purgeCloudflare();

		/**
		 * Fires after AllFeedback clears the page cache. Hook a CDN purge here.
		 *
		 * @since 1.2.1
		 */
		do_action( 'allfeedback_page_cache_purged' );
	}

	/**
	 * Purge Cloudflare through the official Cloudflare plugin, when it is connected.
	 * Without that plugin there are no credentials to purge with; the session
	 * request still hides or shows paused surveys on cached pages.
	 *
	 * @return void
	 * @since  1.3.2
	 */
	private static function purgeCloudflare(): void {
		$class = '\\Cloudflare\\APO\\WordPress\\Hooks';
		if ( ! class_exists( $class ) || ! method_exists( $class, 'purgeCacheEverything' ) ) {
			return;
		}

		try {
			( new $class() )->purgeCacheEverything();
		} catch ( \Throwable $e ) {
			// A failed CDN purge must not break the request that triggered it.
			unset( $e );
		}
	}
}
