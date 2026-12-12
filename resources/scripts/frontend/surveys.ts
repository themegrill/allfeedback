import type { AllfbConfig, Survey } from './types';

/*
 * Survey questions, by survey ID. The page HTML normally carries them (widget
 * config and embed markup), so the survey shows without a request. Pages cached
 * before 1.2.1 do not: then the survey is fetched once and shared.
 */

const surveys = new Map<number, Survey>();
const pending = new Map<number, Promise<Survey>>();

/** Store survey data printed into the page. Ignores anything malformed. */
export function primeSurvey( data: unknown ): void {
	const survey = data as Survey | null | undefined;
	if ( survey && typeof survey.id === 'number' && survey.id > 0 ) {
		surveys.set( survey.id, survey );
	}
}

/** The survey if it is already known, without a request. */
export function cachedSurvey( surveyId: number ): Survey | null {
	return surveys.get( surveyId ) ?? null;
}

/** The survey, from the page data or one shared request. */
export function loadSurvey( cfg: AllfbConfig, surveyId: number ): Promise<Survey> {
	const known = surveys.get( surveyId );
	if ( known ) return Promise.resolve( known );

	const inFlight = pending.get( surveyId );
	if ( inFlight ) return inFlight;

	// No X-WP-Nonce: a published survey is public, and a cached nonce would
	// make WordPress reject the request for logged-in visitors.
	const request = fetch( `${ cfg.restUrl }surveys/${ surveyId }` )
		.then( ( res ) => {
			if ( ! res.ok ) throw new Error( `HTTP ${ res.status }` );
			return res.json() as Promise<{ success: boolean; data: Survey }>;
		} )
		.then( ( json ) => {
			if ( ! json.success || ! json.data ) throw new Error( 'Bad response' );
			surveys.set( surveyId, json.data );
			return json.data;
		} )
		.finally( () => pending.delete( surveyId ) );

	pending.set( surveyId, request );
	return request;
}
