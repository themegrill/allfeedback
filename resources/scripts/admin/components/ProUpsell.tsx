/**
 * Shared pieces for locked AllFeedback Pro features: the pricing link, the
 * PRO chip and the hover message with its upgrade link.
 */
import { __ } from '@wordpress/i18n';
import { ArrowUpRight, Lock } from 'lucide-react';

export const PRO_MESSAGE = __(
	'PRO feature. Upgrade to AllFeedback Pro to use this.',
	'allfeedback',
);

/** Pricing page link, tagged with where in the plugin it was clicked. */
export const proPricingUrl = (medium: string, campaign: string): string => {
	const params = new URLSearchParams({
		utm_source: 'allfeedback-free',
		utm_medium: medium,
		utm_campaign: campaign,
		utm_content: 'Upgrade to Pro',
	});
	return `https://allfeedback.net/pricing/?${params.toString()}`;
};

/** Hover content for a locked feature: the message plus an upgrade link. */
export const ProTooltip = ({ href }: { href: string }) => (
	<span className="flex flex-col items-start gap-1.5">
		<span>{PRO_MESSAGE}</span>
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			// WP admin link colours outrank utility classes; inherit the tooltip's text colour.
			style={{ color: 'inherit' }}
			className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
		>
			{__('Upgrade to Pro', 'allfeedback')}
			<ArrowUpRight className="size-3.5" aria-hidden="true" />
		</a>
	</span>
);

/** The PRO chip; a link to the pricing page when given an href. */
export const ProChip = ({ label, href }: { label?: string; href?: string }) => {
	const className =
		'border-warning/30 bg-warning-subtle text-warning-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-none font-semibold whitespace-nowrap no-underline';
	const content = (
		<>
			<Lock className="size-[11px]" aria-hidden="true" />
			{label ?? __('PRO', 'allfeedback')}
		</>
	);

	if (!href) {
		return <span className={className}>{content}</span>;
	}

	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label={__('Upgrade to AllFeedback Pro', 'allfeedback')}
			className={`${className} hover:text-warning-foreground focus:text-warning-foreground cursor-pointer`}
		>
			{content}
		</a>
	);
};
