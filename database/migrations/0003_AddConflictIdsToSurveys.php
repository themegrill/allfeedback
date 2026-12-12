<?php
/**
 * Migration: AddConflictIdsToSurveys.
 *
 * @package AllFeedback\Database\Migrations
 * @since   1.3.0
 */

declare(strict_types=1);

namespace AllFeedback\Database\Migrations;

defined( 'ABSPATH' ) || exit;

use AllFeedback\Infrastructure\Database\Migration;

/**
 * Adds a `conflict_ids` column to af_surveys: the IDs of the surveys named in
 * `conflict_reason`, so the reason can be cleared when they stop being published.
 *
 * @since 1.3.0
 */
class AddConflictIdsToSurveys extends Migration {

	/**
	 * Apply the migration.
	 *
	 * @since 1.3.0
	 */
	public function up(): void {
		global $wpdb;

		$table = $this->table( 'af_surveys' );

		$column = $wpdb->get_results( // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching
			$wpdb->prepare( 'SHOW COLUMNS FROM %i LIKE %s', $table, 'conflict_ids' )
		);

		if ( ! empty( $column ) ) {
			return;
		}

		$wpdb->query( "ALTER TABLE `{$table}` ADD COLUMN `conflict_ids` varchar(255) DEFAULT NULL AFTER `conflict_reason`" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange
	}

	/**
	 * Roll back the migration.
	 *
	 * @since 1.3.0
	 */
	public function down(): void {
		global $wpdb;

		$table = $this->table( 'af_surveys' );
		$wpdb->query( "ALTER TABLE `{$table}` DROP COLUMN IF EXISTS `conflict_ids`" ); // phpcs:ignore WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching, WordPress.DB.DirectDatabaseQuery.SchemaChange
	}
}
