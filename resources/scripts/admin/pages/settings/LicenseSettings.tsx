import {
	ProChip,
	proPricingUrl,
	ProTooltip,
} from '@/admin/components/ProUpsell';
import { Tooltip } from '@/admin/components/Tooltip';
import { EXTENSION_FILTERS } from '@/shared/extensions';
import { applyFilters } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import { KeyRound } from 'lucide-react';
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
		<div>
			<div className="border-border/50 flex items-center gap-3 border-b px-6 py-4">
				<div className="bg-primary/10 flex size-9 items-center justify-center rounded-xl">
					<KeyRound className="text-primary size-[18px]" />
				</div>
				<h3
					className="text-md text-foreground font-semibold"
					style={{ margin: 0 }}
				>
					{__('License', 'allfeedback')}
				</h3>
				<Tooltip
					content={
						<ProTooltip
							href={proPricingUrl('license-settings', 'license-upsell')}
						/>
					}
				>
					<span className="inline-flex">
						<ProChip
							href={proPricingUrl('license-settings', 'license-upsell')}
						/>
					</span>
				</Tooltip>
			</div>
			<p className="text-muted-foreground p-6 text-base">
				{__(
					'A license key unlocks AllFeedback Pro features such as conditional logic, page exclusions and AI abilities. Install and activate AllFeedback Pro, then enter your license key here.',
					'allfeedback',
				)}
			</p>
		</div>
	);
};

export default LicenseSettings;
