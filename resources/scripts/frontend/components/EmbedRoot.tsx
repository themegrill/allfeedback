import type { AllfbConfig } from '../types';
import { SurveyPanel } from './SurveyPanel';

interface EmbedRootProps {
	cfg:      AllfbConfig;
	surveyId: number;
}

export const EmbedRoot = ( { cfg, surveyId }: EmbedRootProps ) => (
	<SurveyPanel
		cfg={ cfg }
		surveyId={ surveyId }
	/>
);
