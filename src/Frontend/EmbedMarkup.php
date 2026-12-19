<?php
/**
 * Embed markup for the survey shortcode and block.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */

declare(strict_types=1);

namespace AllFeedback\Frontend;

defined( 'ABSPATH' ) || exit;

use AllFeedback\Domain\Survey\Survey;

/**
 * Builds the embed container and the survey data the widget renders from.
 *
 * The survey's questions are printed into the page so the survey shows without
 * a REST request. Nothing visitor-specific goes in: the HTML may be cached.
 *
 * @package AllFeedback\Frontend
 * @since   1.2.1
 */
final class EmbedMarkup {

	/**
	 * Return the embed container for a survey, with its data and a loading spinner.
	 *
	 * @param  Survey $survey    Published survey, live or paused.
	 * @param  int    $survey_id Survey ID to render; may differ from the survey's own after a filter.
	 * @param  string $color     Accent color for the spinner, a hex value; empty for the default.
	 * @return string
	 * @since  1.2.1
	 */
	public static function render( Survey $survey, int $survey_id, string $color = '' ): string {
		$data_attrs = '';

		// The data belongs to $survey; skip it if a filter swapped the ID.
		if ( $survey_id === $survey->getId() ) {
			$data_attrs = sprintf(
				' data-audience="%s" data-survey="%s"',
				esc_attr( Audience::of( $survey->getSettings() ) ),
				esc_attr( (string) wp_json_encode( self::surveyData( $survey ) ) )
			);

			// Paused: wait for the session request instead of showing straight away.
			if ( ! $survey->isLive() ) {
				$data_attrs .= ' data-paused="1"';
			}
		}

		$style = preg_match( '/^#[0-9a-fA-F]{3,8}$/', $color ) ? sprintf( ' style="--allfb-color:%s"', esc_attr( $color ) ) : '';

		return sprintf(
			'<div class="allfb-embed" data-survey-id="%d"%s role="region" aria-label="%s"%s><div class="allfb-spinner" aria-label="%s"></div></div>',
			$survey_id,
			$data_attrs,
			esc_attr( $survey->getTitle() ),
			$style,
			esc_attr__( 'Loading…', 'allfeedback' )
		);
	}

	/**
	 * Return the public survey fields the widget renders from.
	 *
	 * @param  Survey $survey Live survey.
	 * @return array{id: int, title: string, form_schema: array<mixed>|null, settings: array<string, mixed>|null}
	 * @since  1.2.1
	 */
	public static function surveyData( Survey $survey ): array {
		$form_schema = $survey->getFormSchema();
		$settings    = $survey->getPublicSettings();

		/**
		 * Filters the survey data printed into the page for the widget and embeds.
		 *
		 * @since 1.2.1
		 *
		 * @param array  $data   Survey id, title, form_schema and settings.
		 * @param Survey $survey Survey being rendered.
		 */
		return apply_filters(
			'allfeedback_frontend_survey_data',
			[
				'id'          => $survey->getId(),
				'title'       => $survey->getTitle(),
				'form_schema' => $form_schema !== [] ? $form_schema : null,
				'settings'    => $settings !== [] ? $settings : null,
			],
			$survey
		);
	}
}
