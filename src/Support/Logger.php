<?php
/**
 * Logger.
 *
 * @package AllFeedback\Support
 * @since   1.0.0
 */

declare(strict_types=1);

namespace AllFeedback\Support;

defined( 'ABSPATH' ) || exit;

use AllFeedback\Core\Settings\SettingsManager;

/**
 * Class Logger
 *
 * File-based structured logger for AllFeedback.
 *
 * ── Storage ───────────────────────────────────────────────────────────────
 *
 * One log file per day, stored in the WordPress uploads directory:
 *   {uploads}/allfeedback/logs/allfeedback-{Y-m-d}-{secret}.log
 *
 * {secret} is random and stored once in an option, so file names can't be
 * guessed on servers that ignore .htaccess (e.g. Nginx). The directory also
 * gets an .htaccess (Apache 2.2 and 2.4 syntax) and an index.php.
 * Log content is served exclusively through GET /allfeedback/v1/logs/{id}.
 *
 * ── Settings ──────────────────────────────────────────────────────────────
 *
 * All behaviour is controlled by advanced.logging.*:
 *   enabled        — master switch for debug/info/warning/error writes
 *   level          — minimum severity: error | warning | info | debug
 *   retention_days — files older than N days are pruned on each write
 *
 * FATAL errors from the plugin are captured whenever logging is enabled,
 * whatever the level setting.
 *
 * ── Entry format ──────────────────────────────────────────────────────────
 *
 *   [2026-04-13T10:30:00+00:00] [ERROR] Message {"key": "value"}
 *   [2026-04-13T10:30:00+00:00] [FATAL] Uncaught TypeError … {"file":"…","line":42}
 *
 * ── Usage ─────────────────────────────────────────────────────────────────
 *
 *   $logger->error( 'Survey submission failed.', [ 'survey_id' => 1 ] );
 *   $logger->warning( 'Deprecated field used.', [ 'field' => 'foo' ] );
 *   $logger->info( 'Settings updated.', [ 'page' => 'general' ] );
 *   $logger->debug( 'Pipeline context.', [ 'step' => 'validate' ] );
 *
 *   // Called once from CoreServiceProvider::boot():
 *   $logger->registerShutdownHandler();
 *
 * @package AllFeedback\Support
 * @since   1.0.0
 */
class Logger {

	/**
	 * Severity map used to compare levels numerically.
	 * Higher number = more severe.
	 *
	 * @var array<string, int>
	 * @since 1.0.0
	 */
	private const LEVELS = [
		'debug'   => 100,
		'info'    => 200,
		'warning' => 400,
		'error'   => 500,
	];

	/**
	 * Option holding the random part of log file names.
	 *
	 * @var string
	 * @since 1.3.0
	 */
	private const SECRET_OPTION = 'allfeedback_log_secret';

	/**
	 * Option set once no log file with a guessable name is left.
	 *
	 * @var string
	 * @since 1.3.0
	 */
	private const HARDENED_OPTION = 'allfeedback_logs_hardened';

	/**
	 * Rules written to the log directory's .htaccess.
	 *
	 * @var string
	 * @since 1.3.0
	 */
	private const HTACCESS = "<IfModule mod_authz_core.c>\n\tRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\n\tDeny from all\n</IfModule>\n";

	/**
	 * Whether ensureDirectory() already ran in this request.
	 *
	 * @var bool
	 * @since 1.3.0
	 */
	private bool $directory_ready = false;

	/**
	 * PHP error types that are considered fatal and always logged.
	 *
	 * These errors halt execution — they cannot be caught by a try/catch.
	 * E_RECOVERABLE_ERROR is included because it surfaces as a fatal in
	 * PHP 8.x when a type constraint is violated.
	 *
	 * @var int[]
	 * @since 1.0.0
	 */
	private const FATAL_TYPES = [
		E_ERROR,
		E_PARSE,
		E_CORE_ERROR,
		E_COMPILE_ERROR,
		E_USER_ERROR,
		E_RECOVERABLE_ERROR,
	];

	/**
	 * Constructor.
	 *
	 * @param  SettingsManager $settings Plugin settings (for enabled, level, retention_days).
	 * @since  1.0.0
	 */
	public function __construct(
		private readonly SettingsManager $settings,
	) {}

	/**
	 * Log a DEBUG-level message.
	 *
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Additional key→value context.
	 * @return void
	 * @since  1.0.0
	 */
	public function debug( string $message, array $context = [] ): void {
		$this->log( 'debug', $message, $context );
	}

	/**
	 * Log an INFO-level message.
	 *
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Additional key→value context.
	 * @return void
	 * @since  1.0.0
	 */
	public function info( string $message, array $context = [] ): void {
		$this->log( 'info', $message, $context );
	}

	/**
	 * Log a WARNING-level message.
	 *
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Additional key→value context.
	 * @return void
	 * @since  1.0.0
	 */
	public function warning( string $message, array $context = [] ): void {
		$this->log( 'warning', $message, $context );
	}

	/**
	 * Log an ERROR-level message.
	 *
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Additional key→value context.
	 * @return void
	 * @since  1.0.0
	 */
	public function error( string $message, array $context = [] ): void {
		$this->log( 'error', $message, $context );
	}

	/**
	 * Register a PHP shutdown function that captures fatal errors.
	 *
	 * Must be called once from CoreServiceProvider::boot(). Fatals are
	 * written only when logging is enabled, whatever the level setting.
	 *
	 * Only errors whose file path contains the plugin directory are captured —
	 * fatals from WordPress core or other plugins are not our responsibility.
	 *
	 * @return void
	 * @since  1.0.0
	 */
	public function registerShutdownHandler(): void {
		$plugin_dir_raw = defined( 'ALLFEEDBACK_PLUGIN_FILE' ) ? realpath( plugin_dir_path( ALLFEEDBACK_PLUGIN_FILE ) ) : false;
		$plugin_dir     = $plugin_dir_raw !== false ? $plugin_dir_raw : '';

		register_shutdown_function(
			function () use ( $plugin_dir ): void {
				$error = error_get_last();

				if ( $error === null ) {
					return;
				}

				if ( ! in_array( $error['type'], self::FATAL_TYPES, true ) ) {
					return;
				}

				if ( $plugin_dir !== '' && strpos( $error['file'], $plugin_dir ) === false ) {
					return;
				}

				$this->writeFatal(
					$error['message'],
					[
						'file' => $error['file'],
						'line' => $error['line'],
						'type' => $error['type'],
					]
				);
			}
		);
	}

	/**
	 * Absolute filesystem path to the log directory (no trailing slash).
	 *
	 * @return string
	 * @since  1.0.0
	 */
	public function logDir(): string {
		return wp_upload_dir()['basedir'] . '/allfeedback/logs';
	}

	/**
	 * Create the log directory and protect it from direct HTTP access.
	 *
	 * Safe to call multiple times — is a no-op if already set up.
	 *
	 * @return bool True if the directory exists and is writable.
	 * @since  1.0.0
	 */
	public function ensureDirectory(): bool {
		$dir = $this->logDir();

		if ( ! wp_mkdir_p( $dir ) ) {
			return false;
		}

		$htaccess = $dir . '/.htaccess';
		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		if ( ! file_exists( $htaccess ) || file_get_contents( $htaccess ) !== self::HTACCESS ) {
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			file_put_contents( $htaccess, self::HTACCESS );
		}

		$index = $dir . '/index.php';
		if ( ! file_exists( $index ) ) {
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			file_put_contents( $index, "<?php\n// Silence is golden.\n" );
		}

		$this->renameGuessableLogs();
		$this->directory_ready = true;

		return wp_is_writable( $dir );
	}

	/**
	 * Apply log hardening on sites upgraded from before 1.3.0.
	 *
	 * Runs on admin_init and retries until no file with a guessable name is
	 * left (a rename can fail, e.g. on read-only storage). After that it does
	 * nothing more than one option read.
	 *
	 * @return void
	 * @since  1.3.0
	 */
	public function maybeUpgrade(): void {
		if ( get_option( self::HARDENED_OPTION ) !== '1' && is_dir( $this->logDir() ) ) {
			$this->ensureDirectory();
		}
	}

	/**
	 * Random part of log file names, created on first use.
	 *
	 * @return string Lowercase hex, so file IDs still match the logs REST route.
	 * @since  1.3.0
	 */
	private function secret(): string {
		$secret = (string) get_option( self::SECRET_OPTION, '' );

		if ( preg_match( '/^[a-f0-9]{32}$/', $secret ) !== 1 ) {
			$secret = bin2hex( random_bytes( 16 ) );
			update_option( self::SECRET_OPTION, $secret, false );
		}

		return $secret;
	}

	/**
	 * Add the secret to log files written before 1.3.0 (allfeedback-{Y-m-d}.log).
	 *
	 * @return void
	 * @since  1.3.0
	 */
	private function renameGuessableLogs(): void {
		$pattern = $this->logDir() . '/allfeedback-[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].log';
		$files   = glob( $pattern );

		foreach ( is_array( $files ) ? $files : [] as $file ) {
			$target = substr( $file, 0, -4 ) . '-' . $this->secret() . '.log';

			if ( ! file_exists( $target ) ) {
				// A failed rename keeps the old file, so no log is lost.
				// phpcs:ignore WordPress.WP.AlternativeFunctions.rename_rename, WordPress.PHP.NoSilencedErrors.Discouraged
				@rename( $file, $target );
				continue;
			}

			// Both exist: move the old entries into the new file, then remove the old one.
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			$old = file_get_contents( $file );
			// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
			if ( $old !== false && file_put_contents( $target, $old, FILE_APPEND | LOCK_EX ) !== false ) {
				wp_delete_file( $file );
			}
		}

		if ( glob( $pattern ) === [] ) {
			update_option( self::HARDENED_OPTION, '1' );
		}
	}

	/**
	 * Check whether logging is switched on via settings.
	 *
	 * @return bool
	 * @since  1.0.0
	 */
	private function isEnabled(): bool {
		return (bool) $this->settings->get( 'advanced.logging.enabled' );
	}

	/**
	 * Check whether `$level` meets the minimum configured threshold.
	 *
	 * @param  string $level One of: `debug` | `info` | `warning` | `error`.
	 * @return bool
	 * @since  1.0.0
	 */
	private function meetsThreshold( string $level ): bool {
		$threshold = (string) ( $this->settings->get( 'advanced.logging.level' ) ?? 'error' );
		return ( self::LEVELS[ $level ] ?? 0 ) >= ( self::LEVELS[ $threshold ] ?? 0 );
	}

	/**
	 * Return the absolute path to today's log file.
	 *
	 * @return string
	 * @since  1.0.0
	 */
	private function currentLogFile(): string {
		return $this->logDir() . '/allfeedback-' . gmdate( 'Y-m-d' ) . '-' . $this->secret() . '.log';
	}

	/**
	 * Format a single log entry line.
	 *
	 * Example: `[2026-04-13T10:30:00+00:00] [ERROR] Message {"key":"value"}`
	 *
	 * @param  string               $level   Severity label.
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Key→value context pairs.
	 * @return string
	 * @since  1.0.0
	 */
	private function format( string $level, string $message, array $context ): string {
		$entry = sprintf( '[%s] [%s] %s', gmdate( 'c' ), strtoupper( $level ), $message );

		if ( ! empty( $context ) ) {
			$entry .= ' ' . wp_json_encode( $context, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );
		}

		return $entry;
	}

	/**
	 * Write a log entry to today's log file when logging is enabled.
	 *
	 * @param  string               $level   Severity label.
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Key→value context pairs.
	 * @return void
	 * @since  1.0.0
	 */
	private function log( string $level, string $message, array $context ): void {
		if ( ! $this->isEnabled() ) {
			return;
		}

		$this->write( $level, $message, $context );
		$this->pruneOldLogs();
	}

	/**
	 * Write a FATAL entry when logging is enabled, whatever the level setting.
	 *
	 * Used exclusively by the shutdown handler. Does not prune old logs
	 * because shutdown functions run after normal PHP execution has ended
	 * and other resources may already be released.
	 *
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Key→value context pairs.
	 * @return void
	 * @since  1.0.0
	 */
	private function writeFatal( string $message, array $context ): void {
		if ( ! $this->isEnabled() ) {
			return;
		}

		$this->write( 'fatal', $message, $context );
	}

	/**
	 * Low-level file write — no guards, no pruning.
	 *
	 * Called by both `log()` and `writeFatal()`.
	 *
	 * @param  string               $level   Severity label.
	 * @param  string               $message Human-readable message.
	 * @param  array<string, mixed> $context Key→value context pairs.
	 * @return void
	 * @since  1.0.0
	 */
	private function write( string $level, string $message, array $context ): void {
		if ( ! $this->directory_ready && ! $this->ensureDirectory() ) {
			return;
		}

		$entry = $this->format( $level, $message, $context );

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
		file_put_contents( $this->currentLogFile(), $entry . PHP_EOL, FILE_APPEND | LOCK_EX );
	}

	/**
	 * Delete log files older than the configured retention period.
	 *
	 * Called after every normal write. Skipped in `writeFatal()` because
	 * shutdown functions should do as little as possible.
	 *
	 * @return void
	 * @since  1.0.0
	 */
	private function pruneOldLogs(): void {
		$days = (int) ( $this->settings->get( 'advanced.logging.retention_days' ) ?? 30 );

		if ( $days <= 0 ) {
			return;
		}

		$cutoff    = strtotime( "-{$days} days" );
		$files_raw = glob( $this->logDir() . '/allfeedback-*.log' );
		$files     = $files_raw !== false ? $files_raw : [];

		foreach ( $files as $file ) {
			if ( is_file( $file ) && filemtime( $file ) < $cutoff ) {
				wp_delete_file( $file );
			}
		}
	}
}
