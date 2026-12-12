import type { AllfbConfig, VisitorSession } from './types';

/*
 * Page HTML may be served from a page cache, so it carries nothing about the
 * visitor. Nonces, login state, audience and display history come from the
 * session request, which goes through admin-ajax: page caches skip it and it
 * sees the login cookie. It runs once when the widget starts, and again if a
 * REST call is rejected (a nonce can expire on a page left open for hours).
 */

let inFlight: Promise<VisitorSession | null> | null = null;

/**
 * Fetch fresh nonces and, for the given surveys, audience and display state.
 * Concurrent calls share one request. Resolves to null if the request fails.
 */
export function loadSession( cfg: AllfbConfig, surveyIds: number[] = [] ): Promise<VisitorSession | null> {
	if ( inFlight ) return inFlight;

	// Pages cached before 1.2.1 have no ajaxUrl: admin-ajax normally sits under the site URL.
	const ajaxUrl = cfg.ajaxUrl || `${ cfg.siteUrl }wp-admin/admin-ajax.php?action=allfeedback_session`;
	const url     = new URL( ajaxUrl, window.location.href );
	if ( surveyIds.length ) url.searchParams.set( 'surveys', surveyIds.join( ',' ) );

	inFlight = fetch( url.toString(), { credentials: 'same-origin', cache: 'no-store' } )
		.then( ( res ) => ( res.ok ? res.json() as Promise<{ success: boolean; data: VisitorSession }> : null ) )
		.then( ( json ) => {
			if ( ! json?.success || ! json.data ) return null;
			cfg.nonce       = json.data.nonce;
			cfg.submitNonce = json.data.submitNonce;
			return json.data;
		} )
		.catch( () => null )
		.finally( () => { inFlight = null; } );

	return inFlight;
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
			headers:     { ...( init.headers as Record<string, string> | undefined ), 'X-WP-Nonce': cfg.nonce ?? '' },
		} );
	};

	// The survey can render before the session request returns: wait for its nonces.
	if ( ! cfg.nonce ) await loadSession( cfg );

	const res = await send();
	if ( res.status !== 403 ) return res;

	const session = await loadSession( cfg );
	return session ? send() : res;
}
