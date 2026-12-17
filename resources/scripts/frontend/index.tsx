import '../../styles/frontend.pcss';
import { StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { StateManager } from './state';
import { loadSession } from './session';
import { cachedSurvey, loadSurvey, primeSurvey } from './surveys';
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
	// Pages cached before 1.2.1 carry no questions: fetch them now, during the
	// trigger delay, rather than when the panel opens.
	if ( ! cachedSurvey( surveyConfig.id ) ) {
		loadSurvey( cfg, surveyConfig.id ).catch( () => {} );
	}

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

interface EmbedMount {
	el:       HTMLElement;
	surveyId: number;
	/** Survey audience from the page markup; absent on pages cached before 1.2.1. */
	audience: string | undefined;
	/** The survey was paused when the page was rendered; the session request decides. */
	paused:   boolean;
}

function readEmbeds(): EmbedMount[] {
	return Array.from( document.querySelectorAll<HTMLElement>( '.allfb-embed[data-survey-id]' ) )
		.map( ( el ) => {
			const surveyId = parseInt( el.dataset.surveyId ?? '', 10 );
			if ( el.dataset.survey ) {
				try {
					primeSurvey( JSON.parse( el.dataset.survey ) );
				} catch {
					// Malformed data: the survey is fetched instead.
				}
			}
			return { el, surveyId, audience: el.dataset.audience, paused: el.dataset.paused === '1' };
		} )
		.filter( ( m ) => m.surveyId > 0 );
}

/** True when the embed can show before the session request: everyone may see it and its questions are in the page. */
function canRenderEarly( mount: EmbedMount ): boolean {
	return mount.audience === 'all' && ! mount.paused && cachedSurvey( mount.surveyId ) !== null;
}

function renderEmbed( cfg: AllfbConfig, mount: EmbedMount ): Root {
	mount.el.style.setProperty( '--allfb-color', cfg.settings.color );
	const root = createRoot( mount.el );
	root.render(
		<StrictMode>
			<EmbedRoot cfg={ cfg } surveyId={ mount.surveyId } />
		</StrictMode>,
	);
	return root;
}

/**
 * Settle embeds once the session request returns. Early embeds keep their form
 * unless the server says the survey is no longer available.
 */
function finishEmbeds( cfg: AllfbConfig, mounts: EmbedMount[], early: Map<EmbedMount, Root>, session: VisitorSession | null ): void {
	mounts.forEach( ( mount ) => {
		const root = early.get( mount );

		if ( root ) {
			// No session: keep the form; submitting retries the session.
			if ( ! session ) return;
			// Paused or gone since the page was cached: remove it.
			if ( ! session.surveys[ String( mount.surveyId ) ] ) {
				root.unmount();
				mount.el.replaceChildren();
			} else if ( ! isAllowed( mount.surveyId, session ) ) {
				root.render( <SurveyUnavailable /> );
			}
			return;
		}

		if ( ! session ) {
			createRoot( mount.el ).render( <p className="allfb-panel__error">Unable to load survey.</p> );
			return;
		}
		// Not live (paused or gone): show nothing, as an uncached page would.
		if ( ! session.surveys[ String( mount.surveyId ) ] ) {
			mount.el.replaceChildren();
			return;
		}
		if ( ! isAllowed( mount.surveyId, session ) ) {
			createRoot( mount.el ).render( <SurveyUnavailable /> );
			return;
		}

		renderEmbed( cfg, mount );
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
	const mounts = readEmbeds();
	surveyConfigs.forEach( ( c ) => primeSurvey( c.survey ) );

	const surveyIds = [
		...surveyConfigs.map( ( c ) => c.id ),
		...mounts.map( ( m ) => m.surveyId ),
	].filter( ( id ) => id > 0 );
	if ( ! surveyIds.length ) return;

	// One uncached request decides everything visitor-specific: nonces, login
	// state, audience and display history. Without it, no widget is shown.
	const sessionRequest = loadSession( cfg, surveyIds );

	// Embeds everyone may see don't need the session to render: show them now.
	const early = new Map<EmbedMount, Root>();
	mounts.filter( canRenderEarly ).forEach( ( mount ) => early.set( mount, renderEmbed( cfg, mount ) ) );

	const session = await sessionRequest;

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

	finishEmbeds( cfg, mounts, early, session );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => void bootstrap() );
} else {
	void bootstrap();
}
