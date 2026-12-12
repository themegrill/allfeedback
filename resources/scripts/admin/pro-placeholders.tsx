/**
 * Locked placeholders for AllFeedback Pro features, shown when Pro is not
 * installed so free users can see what Pro adds. Each one is added only when
 * no add-on registered a real extension with the same name, so AllFeedback
 * Pro's own (licensed or locked) versions always win.
 */
import {
	PRO_MESSAGE,
	ProChip,
	proPricingUrl,
	ProTooltip,
} from '@/admin/components/ProUpsell';
import { Tooltip } from '@/admin/components/Tooltip';
import { Switch } from '@/components/ui/switch';
import { EXTENSION_FILTERS } from '@/shared/extensions';
import { addFilter } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ResponsesActionProps } from './pages/responses/actions';

// Runs after add-ons (default priority 10), so it can see what they added.
const PRIORITY = 999;

/** A greyed-out row for a Pro feature, with the upgrade message and link on hover. */
const LockedRow = ({
	title,
	description,
	control,
	href,
}: {
	title: string;
	description: string;
	control?: ReactNode;
	href: string;
}) => (
	<Tooltip content={<ProTooltip href={href} />}>
		<div
			tabIndex={0}
			role="note"
			aria-label={`${title}. ${PRO_MESSAGE}`}
			className="border-border/60 flex cursor-not-allowed items-start gap-3 rounded-lg border border-dashed px-3 py-2.5 select-none"
		>
			<div className="min-w-0 flex-1 opacity-60">
				<div className="text-foreground flex items-center gap-2 text-sm font-medium">
					{title}
				</div>
				<p className="text-muted-foreground mt-0.5 text-[13px] leading-relaxed">
					{description}
				</p>
			</div>
			{control && (
				<div className="pointer-events-none pt-0.5 opacity-60">{control}</div>
			)}
			<ProChip href={href} />
		</div>
	</Tooltip>
);

const hasNamed = (list: unknown, name: string): boolean =>
	Array.isArray(list) &&
	list.some((item) => (item as { name?: string } | null)?.name === name);

const addUnlessPresent =
	(name: string, placeholder: Record<string, unknown>) => (list: unknown) => {
		const items = Array.isArray(list) ? list : [];
		return hasNamed(items, name) ? items : [...items, placeholder];
	};

// Question settings → Conditional logic.
addFilter(
	EXTENSION_FILTERS.fieldExtensions,
	'allfeedback/pro-placeholder/conditional-logic',
	addUnlessPresent('conditional-logic', {
		name: 'conditional-logic',
		Panel: () => (
			<div className="mt-3">
				<LockedRow
					title={__('Conditional logic', 'allfeedback')}
					description={__(
						'Show or hide this question based on earlier answers.',
						'allfeedback',
					)}
					control={<Switch checked={false} disabled />}
					href={proPricingUrl('survey-builder', 'conditional-logic-upsell')}
				/>
			</div>
		),
	}),
	PRIORITY,
);

// Survey settings → Targeting → Page exclusions.
addFilter(
	EXTENSION_FILTERS.targetingExtensions,
	'allfeedback/pro-placeholder/page-exclusions',
	addUnlessPresent('page-exclusions', {
		name: 'page-exclusions',
		Panel: () => (
			<LockedRow
				title={__('Exclude pages and posts', 'allfeedback')}
				description={__(
					'Show the survey on every page except the ones you pick.',
					'allfeedback',
				)}
				href={proPricingUrl('survey-targeting', 'page-exclusions-upsell')}
			/>
		),
	}),
	PRIORITY,
);

// Settings → Advanced → AI Abilities.
addFilter(
	EXTENSION_FILTERS.advancedSettingsSections,
	'allfeedback/pro-placeholder/ai-abilities',
	addUnlessPresent('ai-abilities', {
		name: 'ai-abilities',
		title: __('AI Abilities', 'allfeedback'),
		Component: () => (
			<LockedRow
				title={__('Let AI create draft surveys', 'allfeedback')}
				description={__(
					'Let AI tools connected to this site read, create and edit your surveys.',
					'allfeedback',
				)}
				control={<Switch checked={false} disabled />}
				href={proPricingUrl('advanced-settings', 'ai-abilities-upsell')}
			/>
		),
	}),
	PRIORITY,
);

// Responses → Export (toolbar and bulk bar).
const EXPORT_PRICING_URL = proPricingUrl('responses', 'export-upsell');

const LockedExport = ({ placement }: ResponsesActionProps) => (
	<Tooltip content={<ProTooltip href={EXPORT_PRICING_URL} />}>
		<span
			tabIndex={0}
			role="note"
			aria-label={`${__('Export', 'allfeedback')}. ${PRO_MESSAGE}`}
			className={
				placement === 'bulkBar'
					? 'flex cursor-not-allowed items-center gap-1.5 px-3 py-3'
					: 'border-border/60 text-foreground/60 flex h-10 cursor-not-allowed items-center gap-2 rounded-lg border border-dashed px-3 text-sm font-medium select-none'
			}
		>
			<span className="flex items-center gap-1.5 text-[13px] font-medium opacity-60">
				<Download className="size-3.5" aria-hidden="true" />
				{__('Export', 'allfeedback')}
			</span>
			<ProChip href={EXPORT_PRICING_URL} />
		</span>
	</Tooltip>
);

addFilter(
	EXTENSION_FILTERS.responsesActions,
	'allfeedback/pro-placeholder/export-responses',
	addUnlessPresent('export-responses', {
		name: 'export-responses',
		Component: LockedExport,
	}),
	PRIORITY,
);
