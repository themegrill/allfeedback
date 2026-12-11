import '../../styles/frontend.pcss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StateManager } from './state';
import { loadSession } from './session';
import type { AllfbConfig, SurveyConfig, VisitorSession } from './types';
import { Widget } from './components/Widget';
import { EmbedRoot } from './components/EmbedRoot';
import { SurveyUnavailable } from './components/SurveyUnavailable';

/**
 * Add the visitor's details from the session request. The page HTML carries
 * none: it may be cached, so login state, admin rights and display history
 * come only from the server.
 */
function withVisitor( surveyConfig: SurveyConfig, session: VisitorSession ): SurveyConfig {
	// Drop anything visitor-specific that HTML cached before 1.2.1 may still carry.
	const { is_logged_in: _l, can_manage: _m, server_state: _s, ...settingsOnly } = surveyConfig;
	const serverState = session.surveys[ String( surveyConfig.id ) ]?.server_state;
	return {
		...settingsOnly,
		is_logged_in: session.is_logged_in,
		can_manage:   session.can_manage,
		...( serverState ? { server_state: serverState } : {} ),
	};
}

function isAllowed( surveyId: number, session: VisitorSession ): boolean {
	return session.surveys[ String( surveyId ) ]?.allowed ?? false;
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
		if ( ! surveyId ) return;

		if ( ! session ) {
			createRoot( mount ).render( <p className="allfb-panel__error">Unable to load survey.</p> );
			return;
		}
		if ( ! isAllowed( surveyId, session ) ) {
			createRoot( mount ).render( <SurveyUnavailable /> );
			return;
		}

		mount.style.setProperty( '--allfb-color', cfg.settings.color );

		createRoot( mount ).render(
			<StrictMode>
				<EmbedRoot cfg={ cfg } surveyId={ surveyId } />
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
			? [ { id: settings.survey_id } ]
			: [];
	const mounts = Array.from( document.querySelectorAll<HTMLElement>( '.allfb-embed[data-survey-id]' ) );

	const surveyIds = [
		...surveyConfigs.map( ( c ) => c.id ),
		...mounts.map( ( m ) => parseInt( m.dataset.surveyId ?? '', 10 ) ),
	].filter( ( id ) => id > 0 );
	if ( ! surveyIds.length ) return;

	// One uncached request decides everything visitor-specific: nonces, login
	// state, audience and display history. Without it, no widget is shown.
	const session = await loadSession( cfg, surveyIds );

	if ( session ) {
		for ( const pageConfig of surveyConfigs ) {
			if ( ! isAllowed( pageConfig.id, session ) ) continue;
			const surveyConfig = withVisitor( pageConfig, session );
			const stateManager = new StateManager( surveyConfig, cfg );
			if ( checkFrequency( surveyConfig, stateManager ) ) {
				initWidget( cfg, surveyConfig, stateManager );
				break;
			}
		}
	}

	initEmbeds( cfg, mounts, session );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => void bootstrap() );
} else {
	void bootstrap();
}
