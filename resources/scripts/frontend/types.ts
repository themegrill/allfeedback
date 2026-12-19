export interface WidgetState {
	impressions:  number;
	submitted:    boolean;
	dismissed_at: number | null;
}

export interface SurveyConfig {
	id:                 number;
	/** Visitor details: set from the session request, never from the page HTML. */
	is_logged_in?:      boolean;
	can_manage?:        boolean;
	server_state?:      WidgetState;
	auto_open?:         boolean;
	display_frequency?: 'once' | 'until_submit';
	max_impressions?:   number;
	reshow_after_days?: number;
	trigger_icon?:      'message' | 'chat' | 'smile' | 'star' | 'pen';
	widget_position?:   'bottom-right' | 'bottom-left' | 'side-tab';
	widget_color?:      string;
	widget_label?:      string;
	/** Side tab launcher text; separate from the panel title. */
	tab_label?:         string;
	/** The survey's questions, printed into the page so it opens without a request. */
	survey?:            Survey;
}

export interface AllfbSettings {
	color:              string;
	position:           'bottom-right' | 'bottom-left' | 'side-tab';
	tab_label?:         string;
	trigger:            'auto' | 'scroll' | 'exit-intent' | 'manual';
	delay:              number;
	scroll_threshold:   number;
	show_on_mobile:     boolean;
	survey_id?:         number;
	survey_configs?:    SurveyConfig[];
	require_consent?:    boolean;
	consent_text?:       string;
	privacy_policy_url?: string;
}

export interface AllfbConfig {
	siteUrl:     string;
	restUrl:     string;
	/** admin-ajax URL for the visitor session request (see session.ts). */
	ajaxUrl?:    string;
	/** Set from the session request; empty until it loads. */
	nonce?:       string;
	submitNonce?: string;
	version:     string;
	settings:    AllfbSettings;
}

export interface VisitorSession {
	nonce:        string;
	submitNonce:  string;
	is_logged_in: boolean;
	can_manage:   boolean;
	surveys:      Record<string, { allowed: boolean; server_state?: WidgetState }>;
}

export interface SurveyField {
	id:              string;
	type:            'text_block' | 'short_text' | 'long_text' | 'email' | 'radio' | 'checkboxes' | 'star_rating' | 'scale' | 'nps';
	label:           string;
	required:        boolean;
	placeholder?:    string;
	options?:        string[];
	starScale?:      'star' | 'number';
	starRange?:      5 | 10;
	scaleMin?:       number;
	scaleMax?:       number;
	scaleLowLabel?:  string;
	scaleHighLabel?: string;
	settings?:       Record<string, unknown>;
}

export interface FormSection {
	id:     string;
	title:  string;
	fields: SurveyField[];
}

export interface FormSchema {
	version:  string;
	sections: FormSection[];
}

export interface SurveySettings {
	thankYouEnabled?:     boolean;
	thankYouTitle?:       string;
	thankYouDescription?: string;
	submitLabel?:         string;
	nextLabel?:           string;
	backLabel?:           string;
	submit_label?:        string;
	next_label?:          string;
	back_label?:          string;
	progressIndicator?:   'dots' | 'numbers' | 'bar' | 'none';
	triggerIcon?:         'message' | 'chat' | 'smile' | 'star' | 'pen';
}

export interface Survey {
	id:          number;
	title:       string;
	form_schema: FormSchema | SurveyField[] | null;
	settings:    SurveySettings | null;
}

export interface NormalizedSettings {
	submitLabel:         string;
	nextLabel:           string;
	backLabel:           string;
	thankYouEnabled:     boolean;
	thankYouTitle:       string;
	thankYouDescription: string;
	progressIndicator:   'dots' | 'numbers' | 'bar' | 'none';
	triggerIcon:         'message' | 'chat' | 'smile' | 'star' | 'pen';
}
