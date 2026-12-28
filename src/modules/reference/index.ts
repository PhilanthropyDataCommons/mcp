import { listBaseFields } from './listBaseFields.ts';
import type { PdcModule } from '../types.ts';

const referenceModule: PdcModule = {
	name: 'reference',
	requiredScopes: [],
	tools: [listBaseFields],
	resources: [],
	prompts: [],
	skills: [],
};

export { referenceModule };
