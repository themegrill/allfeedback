import { useRef, useState } from 'react';
import { filterVisibleSections, mayRevealLaterPages } from '@/shared/extensions';
import { isValidEmail } from '@/shared/validation';
import { restFetch } from '../session';
import { activeSections, normalizeSettings, parseSections, trackEvent } from '../utils';
import type { AllfbConfig, Survey } from '../types';
import { FieldPreview } from './FieldPreview';

function getDeviceType(): 'desktop' | 'tablet' | 'mobile' {
	const ua = navigator.userAgent;
	if ( /tablet|ipad|playbook|silk/i.test( ua ) ) return 'tablet';
	if ( /mobile|android|iphone|ipod|blackberry|opera mini|iemobile/i.test( ua ) ) return 'mobile';
	return 'desktop';
}

function getOrCreateVisitorId(): string {
	const KEY = 'allfeedback_visitor_id';
	let id = localStorage.getItem( KEY );
	if ( ! id ) {
		id = Math.random().toString( 36 ).slice( 2 ) + Date.now().toString( 36 );
		try { localStorage.setItem( KEY, id ); } catch { /* storage blocked */ }
	}
	return id;
}

interface SurveyFormProps {
	cfg:               AllfbConfig;
	survey:            Survey;
	sessionId?:        string;
	onSuccess:         () => void;
	alreadySubmitted?: boolean;
}

export const SurveyForm = ( { cfg, survey, sessionId, onSuccess, alreadySubmitted = false }: SurveyFormProps ) => {
	const allSections = activeSections( parseSections( survey.form_schema ) );
	const ss          = normalizeSettings( survey.settings );

	const requireConsent  = cfg.settings.require_consent ?? false;
	const consentText      = ( cfg.settings.consent_text || '' ).trim() ||
		'I agree to the storage and handling of my data.';
	const privacyPolicyUrl = cfg.settings.privacy_policy_url ?? '';

	const [ stepIndex,    setStepIndex    ] = useState( 0 );
	const [ fieldValues,  setFieldValues  ] = useState<Record<string, string | string[]>>( {} );
	const [ fieldErrors,  setFieldErrors  ] = useState<Record<string, string>>( {} );
	const [ isSubmitting, setIsSubmitting ] = useState( false );
	const [ submitError,  setSubmitError  ] = useState( '' );
	const [ consent,      setConsent      ] = useState( false );
	const [ consentError, setConsentError ] = useState( '' );
	// Set when the visitor presses Next on what turns out to be the final page (e.g. an optional question left blank).
	const [ lastConfirmed, setLastConfirmed ] = useState( false );
	// Honeypot: hidden from people, so only bots fill it in.
	const honeypotRef = useRef<HTMLInputElement>( null );

	const hasStartedRef = useRef( false );

	const sections   = activeSections( filterVisibleSections( allSections, fieldValues ) );
	const totalSteps = sections.length;

	if ( sections.length === 0 ) {
		return <p className="allfb-panel__placeholder">This survey has no questions yet.</p>;
	}

	const currentSection  = sections[ Math.min( stepIndex, totalSteps - 1 ) ];
	const isLastStep      = stepIndex === totalSteps - 1 &&
		( lastConfirmed || ! mayRevealLaterPages( allSections, sections, currentSection.id, fieldValues ) );

	const handleChange = ( fieldId: string, value: string | string[] ) => {
		setFieldValues( ( prev ) => ( { ...prev, [ fieldId ]: value } ) );
		setLastConfirmed( false );
		setFieldErrors( ( prev ) => ( { ...prev, [ fieldId ]: '' } ) );
		if ( ! hasStartedRef.current && sessionId ) {
			hasStartedRef.current = true;
			void trackEvent( cfg, survey.id, 'started', sessionId );
		}
	};

	const validateStep = (): Record<string, string> => {
		const errors: Record<string, string> = {};
		currentSection.fields.forEach( ( field ) => {
			if ( field.type === 'text_block' ) return;
			const val   = fieldValues[ field.id ];
			const empty = ! val || ( Array.isArray( val ) ? val.length === 0 : ! val.trim() );
			if ( empty ) {
				if ( field.required ) errors[ field.id ] = 'This field is required.';
				return;
			}
			if ( field.type === 'email' && ! isValidEmail( String( val ) ) ) {
				errors[ field.id ] = 'Please enter a valid email address.';
			}
		} );
		return errors;
	};

	const handleNext = () => {
		const errors = validateStep();
		if ( Object.keys( errors ).length ) { setFieldErrors( errors ); return; }
		setFieldErrors( {} );
		if ( stepIndex + 1 >= totalSteps ) { setLastConfirmed( true ); return; }
		setStepIndex( ( s ) => s + 1 );
	};

	const handleBack = () => {
		setFieldErrors( {} );
		setConsentError( '' );
		setLastConfirmed( false );
		setStepIndex( ( s ) => s - 1 );
	};

	const handleKeyDown = ( e: React.KeyboardEvent ) => {
		if ( e.key !== 'Enter' ) return;
		if ( ( e.target as HTMLElement ).tagName === 'TEXTAREA' ) return;
		if ( isSubmitting ) return;
		e.preventDefault();
		if ( isLastStep ) handleSubmit(); else handleNext();
	};

	const handleSubmit = async () => {
		const errors = validateStep();
		if ( Object.keys( errors ).length ) { setFieldErrors( errors ); return; }
		setFieldErrors( {} );

		if ( requireConsent && ! consent ) {
			setConsentError( 'You must provide consent to submit.' );
			return;
		}
		setConsentError( '' );

		setIsSubmitting( true );
		setSubmitError( '' );

		const responseData: Record<string, string | string[]> = {};
		// Hidden questions are submitted empty, even if answered before they were hidden.
		const visibleIds = new Set( sections.flatMap( ( s ) => s.fields.map( ( f ) => f.id ) ) );
		allSections.forEach( ( s ) => s.fields.forEach( ( f ) => {
			if ( f.type === 'text_block' ) return;
			const empty = f.type === 'checkboxes' ? [] : '';
			responseData[ f.id ] = visibleIds.has( f.id ) ? ( fieldValues[ f.id ] ?? empty ) : empty;
		} ) );

		const allFields = sections.flatMap( ( s ) => s.fields );
		const scoreField = allFields.find( ( f ) => f.type === 'nps' || f.type === 'star_rating' || f.type === 'scale' );
		const rawScore   = scoreField ? fieldValues[ scoreField.id ] : undefined;
		const score      = rawScore !== undefined && rawScore !== '' && ! Array.isArray( rawScore )
			? Number( rawScore )
			: undefined;

		try {
			const res = await restFetch( cfg, `surveys/${ survey.id }/submit`, () => ( {
				method:  'POST',
				headers: { 'Content-Type': 'application/json' },
				body:    JSON.stringify( {
					nonce:         cfg.submitNonce ?? '',
					response_data: responseData,
					page_url:      window.location.href,
					visitor_token: getOrCreateVisitorId(),
					device_type:   getDeviceType(),
					...( score !== undefined && ! Number.isNaN( score ) ? { score } : {} ),
					...( sessionId ? { session_id: sessionId } : {} ),
					...( honeypotRef.current?.value ? { hp: honeypotRef.current.value } : {} ),
					...( requireConsent ? { consent_given: consent } : {} ),
				} ),
			} ) );
			if ( ! res.ok ) throw new Error( `HTTP ${ res.status }` );
			onSuccess();
		} catch {
			setIsSubmitting( false );
			setSubmitError( 'Submission failed. Please try again.' );
		}
	};

	return (
		<div className="allfb-form-wrapper" onKeyDown={ handleKeyDown }>
			<input
				ref={ honeypotRef }
				type="text"
				name="allfb_website"
				defaultValue=""
				tabIndex={ -1 }
				autoComplete="off"
				aria-hidden="true"
				style={ { position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 } }
			/>
			{ totalSteps > 1 && ss.progressIndicator !== 'none' && (
				<div className={ `allfb-steps${ ss.progressIndicator === 'bar' ? ' allfb-steps--bar' : '' }` }>
					{ ss.progressIndicator === 'dots' && (
						<div className="allfb-steps__dots">
							{ sections.map( ( _, i ) => (
								<span
									key={ i }
									className={ `allfb-steps__dot${ i === stepIndex ? ' is-active' : i < stepIndex ? ' is-done' : '' }` }
								/>
							) ) }
						</div>
					) }
					{ ss.progressIndicator === 'numbers' && (
						<span className="allfb-steps__count allfb-steps__count">{ stepIndex + 1 } / { totalSteps }</span>
					) }
					{ ss.progressIndicator === 'bar' && (
						<div className="allfb-steps__bar-track">
							<div
								className="allfb-steps__bar-fill"
								style={ { width: `${ ( ( stepIndex + 1 ) / totalSteps ) * 100 }%` } }
							/>
						</div>
					) }
				</div>
			) }

			<div className="allfb-form__fields">
				{ ( () => {
					const firstErrorId = currentSection.fields.find( ( f ) => fieldErrors[ f.id ] )?.id;
					return currentSection.fields.map( ( field ) => (
						<FieldPreview
							key={ field.id }
							field={ field }
							value={ fieldValues[ field.id ] ?? ( field.type === 'checkboxes' ? [] : '' ) }
							error={ fieldErrors[ field.id ] ?? '' }
							focusFirst={ field.id === firstErrorId }
							onChange={ ( val ) => handleChange( field.id, val ) }
						/>
					) );
				} )() }
			</div>

			{ isLastStep && requireConsent && (
				<div className="allfb-consent-wrap">
					<label className="allfb-consent">
						<span className={ `allfb-option__checkbox${ consent ? ' is-checked' : '' }` } />
						<input
							type="checkbox"
							className="sr-only"
							checked={ consent }
							onChange={ ( e ) => { setConsent( e.target.checked ); if ( e.target.checked ) setConsentError( '' ); } }
						/>
						<span className="allfb-consent__text">
							{ consentText }
							{ privacyPolicyUrl && (
								<> { ' ' }
									<a href={ privacyPolicyUrl } target="_blank" rel="noopener noreferrer">Privacy Policy</a>
								</>
							) }
						</span>
					</label>
					{ consentError && <p className="allfb-field__error">{ consentError }</p> }
				</div>
			) }

			<div className="allfb-form__footer">
				{ submitError && <p className="allfb-form__submit-error">{ submitError }</p> }
				{ stepIndex > 0 && (
					<button type="button" className="allfb-btn allfb-btn--secondary" onClick={ handleBack }>
						{ ss.backLabel }
					</button>
				) }
				{ isLastStep ? (
					<button
						type="button"
						className="allfb-btn allfb-btn--primary"
						disabled={ isSubmitting || alreadySubmitted || ( requireConsent && ! consent ) }
						onClick={ handleSubmit }
					>
						{ alreadySubmitted ? 'Already submitted' : isSubmitting ? 'Submitting…' : ss.submitLabel }
					</button>
				) : (
					<button type="button" className="allfb-btn allfb-btn--primary" onClick={ handleNext }>
						{ ss.nextLabel }
					</button>
				) }
			</div>
		</div>
	);
};
