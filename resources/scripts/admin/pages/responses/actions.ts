import { EXTENSION_FILTERS } from '@/shared/extensions';
import { applyFilters } from '@wordpress/hooks';
import type { ComponentType } from 'react';

/** Props free passes to every Responses action. Treat as a public API. */
export interface ResponsesActionProps {
	/** Where the action renders: next to the filters, or in the floating bulk bar. */
	placement: 'toolbar' | 'bulkBar';
	/** Response IDs ticked in the table. */
	selectedIds: number[];
	/** Survey picked in the "All Forms" filter, or null for all surveys. */
	surveyId: number | null;
	/** Status picked in the status filter. */
	readFilter: 'all' | 'read' | 'unread';
	/** Every survey, for pickers. */
	surveys: { id: number; title: string }[];
}

export interface ResponsesAction {
	name: string;
	Component: ComponentType<ResponsesActionProps>;
}

/** Actions add-ons registered for the Responses page. */
export function getResponsesActions(): ResponsesAction[] {
	const list = applyFilters(EXTENSION_FILTERS.responsesActions, []);
	if (!Array.isArray(list)) return [];

	return list.filter(
		(item): item is ResponsesAction =>
			typeof item === 'object' &&
			item !== null &&
			typeof (item as ResponsesAction).name === 'string' &&
			typeof (item as ResponsesAction).Component === 'function',
	);
}
