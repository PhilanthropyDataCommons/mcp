import { checkHealth } from './checkHealth.ts';
import type { PdcModule } from '../types.ts';

const healthModule: PdcModule = {
	name: 'health',
	requiredScopes: [],
	tools: [checkHealth],
	resources: [],
	prompts: [],
	skills: [],
};

export { healthModule };
