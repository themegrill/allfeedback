import type { Settings } from '@/admin/api/settings';
import { EXTENSION_FILTERS } from '@/shared/extensions';
import { applyFilters } from '@wordpress/hooks';
import type { ComponentType } from 'react';
import type { FormField, FormSection, FormSettings } from './types';

export interface FieldExtensionProps {
	field: FormField;
	/** Every field that comes before this one, across all pages. */
	precedingFields: FormField[];
	/** Every field in the form, in order. */
	allFields: FormField[];
	onChange: (field: FormField) => void;
}

export interface FieldExtension {
	name: string;
	/** Rendered at the bottom of the field's expanded settings. */
	Panel?: ComponentType<FieldExtensionProps>;
	/** Rendered in the field header, before the Required toggle. */
	HeaderBadge?: ComponentType<FieldExtensionProps>;
	/** 'warning' outlines the field card in amber. */
	getStatus?: (props: FieldExtensionProps) => 'warning' | undefined;
	/**
	 * Feature id saved in `form_schema.requires` when a field uses this extension.
	 * If the add-on is later inactive, free takes the form offline instead of
	 * silently ignoring the feature.
	 */
	feature?: string;
	/** Whether the field uses this extension's feature. */
	isUsedBy?: (field: FormField) => boolean;
}

export const getFieldExtensions = (): FieldExtension[] => {
	const list = applyFilters(EXTENSION_FILTERS.fieldExtensions, []);
	return Array.isArray(list) ? (list as FieldExtension[]) : [];
};

/**
 * Add-on features the form uses, for `form_schema.requires`.
 *
 * Features whose add-on isn't loaded are kept from the last save while any
 * field still carries add-on settings, so saving without the add-on can't
 * quietly bring a form back online with its features ignored.
 */
export const computeRequiredFeatures = (
	sections: FormSection[],
	settings: FormSettings,
	previous: string[],
): string[] => {
	const extensions = getFieldExtensions().filter((ext) => ext.feature);
	const panels = [
		...getTargetingExtensions(),
		...getSettingsExtensions(),
	].filter((ext) => ext.feature);
	const provided = new Set(
		[...extensions, ...panels].map((ext) => ext.feature as string),
	);
	const fields = sections.flatMap((s) => s.fields);
	const used = [
		...extensions
			.filter((ext) => fields.some((f) => ext.isUsedBy?.(f)))
			.map((ext) => ext.feature as string),
		...panels
			.filter((ext) => ext.isUsedBy?.(settings))
			.map((ext) => ext.feature as string),
	];
	const hasAddonSettings =
		fields.some((f) => f.settings && Object.keys(f.settings).length > 0) ||
		Object.keys(settings.extensions ?? {}).length > 0;
	const kept = hasAddonSettings
		? previous.filter((feature) => !provided.has(feature))
		: [];
	return [...new Set([...kept, ...used])];
};

export interface TargetingExtensionProps {
	settings: FormSettings;
	/** This survey's add-on settings (`settings.extensions`). */
	values: Record<string, unknown>;
	/** Merge a patch into `settings.extensions`. */
	onChange: (patch: Record<string, unknown>) => void;
}

export interface TargetingExtension {
	name: string;
	/** Rendered at the bottom of the Targeting card. */
	Panel: ComponentType<TargetingExtensionProps>;
	/** Feature id saved in `form_schema.requires` when the survey uses this extension (see FieldExtension.feature). */
	feature?: string;
	/** Whether the survey's settings use this extension's feature. */
	isUsedBy?: (settings: FormSettings) => boolean;
}

export const getTargetingExtensions = (): TargetingExtension[] => {
	const list = applyFilters(EXTENSION_FILTERS.targetingExtensions, []);
	return Array.isArray(list)
		? (list as TargetingExtension[]).filter((ext) => ext?.Panel)
		: [];
};

export interface SettingsExtension extends Omit<TargetingExtension, 'Panel'> {
	title: string;
	Panel: ComponentType<TargetingExtensionProps & {
		fields: FormField[];
		title: string;
		senderDefaults?: Pick<Settings['email']['delivery'], 'from_name' | 'from_email' | 'reply_to'>;
	}>;
}

export const getSettingsExtensions = (): SettingsExtension[] => {
	const list = applyFilters(EXTENSION_FILTERS.settingsExtensions, []);
	return Array.isArray(list)
		? (list as SettingsExtension[]).filter((ext) => ext?.Panel)
		: [];
};
