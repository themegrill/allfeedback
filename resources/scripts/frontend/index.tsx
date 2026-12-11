import '../../styles/frontend.pcss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StateManager } from './state';
import { loadSession } from './session';
import type { AllfbConfig, SurveyConfig, VisitorSession } from './types';
import { Widget } from './components/Widget';
import { EmbedRoot } from './components/EmbedRoot';
import { SurveyUnavailable } from './components/SurveyUnavailable';

type Audience = 'all' | 'logged_in' | 'logged_out';

/**
 * Decide whether the visitor is in a survey's audience. Only the server's
 * answer from the session request counts: the page HTML may be cached. If that
 * request fails, a logged-in or logged-out survey is not shown.
 */
function checkAudience( surveyId: number, showTo: Audience, session: VisitorSession | null ): boolean {
	if ( showTo === 'all' ) return true;
	return session?.surveys[ String( surveyId ) ]?.allowed ?? false;
}

/** Replace the per-visitor values the page HTML carried with the server's. */
function applySession( surveyConfig: SurveyConfig, session: VisitorSession | null ): SurveyConfig {
	if ( ! session ) return surveyConfig;
	const next: SurveyConfig = {
		...surveyConfig,
		is_logged_in: session.is_logged_in,
		can_manage:   session.can_manage,
	};
	// Only trust state the server just returned for this visitor.
	delete next.server_state;
	const serverState = session.surveys[ String( surveyConfig.id ) ]?.server_state;
	if ( serverState ) next.server_state = serverState;
	return next;
}

function embedAudience( mount: HTMLElement ): Audience {
	const value = mount.dataset.showTo;
	return value === 'logged_in' || value === 'logged_out' ? value : 'all';
}

function checkFrequency( surveyConfig: SurveyConfig, stateManager: StateManager ): boolean {
	const { display_frequency, max_impressions, reshow_after_days } = surveyConfig;

	// Admins can always see the survey again, so they can check it after responding.
	if ( surveyConfig.can_manage ) return true;

	if ( ! display_frequency || ( display_frequency === 'until_submit' && ! max_impressions && ! reshow_after_days ) ) {
		return true;
	}

	const state = stateManager.getState();

	if ( state.submitted ) return false;

	if ( display_frequency === 'once' && state.impressions >= 1 ) return false;

	if ( display_frequency === 'until_submit' ) {
		if ( max_impressions && state.impressions >= max_impressions ) return false;

		if ( reshow_after_days && state.dismissed_at ) {
			const cooldownMs = reshow_after_days * 24 * 60 * 60 * 1000;
			if ( Date.now() - state.dismissed_at < cooldownMs ) return false;
		}
	}

	return true;
}

function initWidget( cfg: AllfbConfig, surveyConfig: SurveyConfig, stateManager: StateManager ): void {
	const container = document.createElement( 'div' );
	document.documentElement.appendChild( container );

	createRoot( container ).render(
		<StrictMode>
			<Widget
				cfg={ cfg }
				surveyConfig={ surveyConfig }
				stateManager={ stateManager }
			/>
		</StrictMode>,
	);
}

function initEmbeds( cfg: AllfbConfig, mounts: HTMLElement[], session: VisitorSession | null ): void {
	mounts.forEach( ( mount ) => {
		const surveyId = parseInt( mount.dataset.surveyId ?? '', 10 );
		const nonce    = mount.dataset.nonce ?? cfg.submitNonce;
		if ( ! surveyId ) return;
		if ( ! checkAudience( surveyId, embedAudience( mount ), session ) ) {
			createRoot( mount ).render( <SurveyUnavailable /> );
			return;
		}

		mount.style.setProperty( '--allfb-color', cfg.settings.color );

		createRoot( mount ).render(
			<StrictMode>
				<EmbedRoot cfg={ cfg } surveyId={ surveyId } nonce={ nonce } />
			</StrictMode>,
		);
	} );
}

async function bootstrap(): Promise<void> {
	const cfg = ( window as Record<string, unknown> ).__ALLFB__ as AllfbConfig | undefined;
	if ( ! cfg?.settings ) return;

	const { settings } = cfg;

	if ( ! settings.show_on_mobile && window.matchMedia( '(max-width: 768px)' ).matches ) {
		return;
	}

	const surveyConfigs: SurveyConfig[] = settings.survey_configs?.length
		? settings.survey_configs
		: settings.survey_id
			? [ { id: settings.survey_id, is_logged_in: false } ]
			: [];
	const mounts = Array.from( document.querySelectorAll<HTMLElement>( '.allfb-embed[data-survey-id]' ) );

	// Only ask the server when a survey's audience depends on login state, so
	// pages without such surveys make no extra request.
	const audienceIds = [
		...surveyConfigs.filter( ( c ) => ( c.show_to ?? 'all' ) !== 'all' ).map( ( c ) => c.id ),
		...mounts.filter( ( m ) => embedAudience( m ) !== 'all' ).map( ( m ) => parseInt( m.dataset.surveyId ?? '', 10 ) ),
	].filter( ( id ) => id > 0 );
	const session = audienceIds.length ? await loadSession( cfg, audienceIds ) : null;

	for ( const pageConfig of surveyConfigs ) {
		if ( ! checkAudience( pageConfig.id, pageConfig.show_to ?? 'all', session ) ) continue;
		const surveyConfig = applySession( pageConfig, session );
		const stateManager = new StateManager( surveyConfig, cfg );
		if ( checkFrequency( surveyConfig, stateManager ) ) {
			initWidget( cfg, surveyConfig, stateManager );
			break;
		}
	}

	initEmbeds( cfg, mounts, session );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => void bootstrap() );
} else {
	void bootstrap();
}
