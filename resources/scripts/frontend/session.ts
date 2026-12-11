import type { AllfbConfig, VisitorSession } from './types';

/*
 * The nonces and login details in `__ALLFB__` come from the page HTML. When a
 * page cache serves that HTML, they can be expired or belong to another
 * visitor. The session request goes through admin-ajax, which page caches skip,
 * and returns fresh values for whoever is really visiting.
 */

let inFlight: Promise<VisitorSession | null> | null = null;
let refreshed = false;

/**
 * Fetch fresh nonces and, for the given surveys, audience and display state.
 * Concurrent calls share one request. Resolves to null if the request fails.
 */
export function loadSession( cfg: AllfbConfig, surveyIds: number[] = [] ): Promise<VisitorSession | null> {
	if ( inFlight ) return inFlight;

	const url = new URL( cfg.ajaxUrl, window.location.href );
	if ( surveyIds.length ) url.searchParams.set( 'surveys', surveyIds.join( ',' ) );

	inFlight = fetch( url.toString(), { credentials: 'same-origin', cache: 'no-store' } )
		.then( ( res ) => ( res.ok ? res.json() as Promise<{ success: boolean; data: VisitorSession }> : null ) )
		.then( ( json ) => {
			if ( ! json?.success || ! json.data ) return null;
			cfg.nonce       = json.data.nonce;
			cfg.submitNonce = json.data.submitNonce;
			refreshed       = true;
			return json.data;
		} )
		.catch( () => null )
		.finally( () => { inFlight = null; } );

	return inFlight;
}

/**
 * The submit nonce to send: the fresh one once a session has loaded,
 * otherwise the one the page rendered.
 */
export function currentSubmitNonce( cfg: AllfbConfig, pageNonce: string ): string {
	return refreshed ? cfg.submitNonce : pageNonce;
}

/**
 * Call the plugin REST API with the current REST nonce. If the request is
 * rejected with 403 (usually an expired or cached nonce), load fresh nonces and
 * try once more. `build` is called for each attempt so it can read fresh values.
 */
export async function restFetch( cfg: AllfbConfig, path: string, build: () => RequestInit = () => ( {} ) ): Promise<Response> {
	const send = () => {
		const init = build();
		return fetch( `${ cfg.restUrl }${ path }`, {
			...init,
			credentials: 'same-origin',
			headers:     { ...( init.headers as Record<string, string> | undefined ), 'X-WP-Nonce': cfg.nonce },
		} );
	};

	const res = await send();
	if ( res.status !== 403 ) return res;

	const session = await loadSession( cfg );
	return session ? send() : res;
}
