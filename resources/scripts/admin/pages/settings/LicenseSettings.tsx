import { EXTENSION_FILTERS } from '@/shared/extensions';
import { applyFilters } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import type { ComponentType } from 'react';

/**
 * The License page component an add-on registers, or null when none does.
 * Free ships no license code: AllFeedback Pro returns its page from the
 * `allfeedback.settings.licensePage` filter.
 */
export const getLicensePage = (): ComponentType | null => {
	const page = applyFilters(EXTENSION_FILTERS.licensePage, null);
	return typeof page === 'function' ? (page as ComponentType) : null;
};

const LicenseSettings = () => {
	const Page = getLicensePage();

	if (Page) {
		return <Page />;
	}

	return (
		<div className="text-muted-foreground p-6 text-base">
			{__(
				'Install and activate AllFeedback Pro to manage your license here.',
				'allfeedback',
			)}
		</div>
	);
};

export default LicenseSettings;
