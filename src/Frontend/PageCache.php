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

		/**
		 * Fires after AllFeedback clears the page cache. Hook a CDN purge here.
		 *
		 * @since 1.2.1
		 */
		do_action( 'allfeedback_page_cache_purged' );
	}
}
