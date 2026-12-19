import { request } from './client';

export type Settings = {
	general: {
		widget: {
			color:            string;
			position:         'bottom-right' | 'bottom-left' | 'side-tab';
			tab_label:        string;
			trigger:          'auto' | 'scroll' | 'exit-intent' | 'manual';
			delay:            number;
			scroll_threshold: number;
			show_on_mobile:   boolean;
		};
	};
	email: {
		delivery: {
			to_email:   string;
			from_name:  string;
			from_email: string;
			reply_to:   string;
		};
		notifications: {
			admin_enabled:      boolean;
			respondent_enabled: boolean;
		};
	};
	advanced: {
		privacy: {
			disable_user_details: boolean;
			require_consent:      boolean;
			consent_text:         string;
			privacy_policy_url:   string;
		};
		logging: {
			enabled:         boolean;
			level:           'error' | 'warning' | 'info' | 'debug';
			retention_days:  number;
		};
		plugin: {
			delete_on_uninstall: boolean;
			usage_tracking:      boolean;
		};
	};
};

type DeepPartial<T> = T extends object
	? { [K in keyof T]?: DeepPartial<T[K]> }
	: T;

export const settingsApi = {
	get: () =>
		request<Settings>('/settings'),

	update: (data: DeepPartial<Settings>) =>
		request<Settings>('/settings', { method: 'PATCH', data }),

	sendTestEmail: (to: string) =>
		request<{ sent: boolean }>('/settings/test-email', { method: 'POST', data: { to } }),
};
