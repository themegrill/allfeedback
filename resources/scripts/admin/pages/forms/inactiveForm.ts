import { EXTENSION_FILTERS } from '@/shared/extensions';
import { applyFilters } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';

/** Shown when a form uses add-on features that aren't active, so it's offline. */
export const INACTIVE_FORM_MESSAGE = __(
	'Some Pro features are used in this form, so it is currently paused. Create a new form or reactivate AllFeedback Pro for this form to start working again.',
	'allfeedback',
);

/** Why a form is paused, and optionally where to fix it. */
export interface InactiveNotice {
	message: string;
	/** Link shown after the message, e.g. to Settings → License. `href` is an admin hash route like `#/settings/license`. */
	action?: { label: string; href: string };
}

/**
 * The notice for a form whose add-on features are missing. Add-ons can
 * replace it (`allfeedback.survey.inactiveNotice`), e.g. AllFeedback Pro
 * names the features and says whether the license needs activating or renewing.
 */
export const getInactiveNotice = (
	missingFeatures: string[],
): InactiveNotice => {
	const fallback: InactiveNotice = { message: INACTIVE_FORM_MESSAGE };
	const notice = applyFilters(
		EXTENSION_FILTERS.inactiveNotice,
		fallback,
		missingFeatures,
	) as InactiveNotice | null;

	if (!notice || typeof notice.message !== 'string' || !notice.message) {
		return fallback;
	}

	const action =
		notice.action &&
		typeof notice.action.label === 'string' &&
		typeof notice.action.href === 'string' &&
		notice.action.href.startsWith('#/')
			? notice.action
			: undefined;

	return { message: notice.message, action };
};
