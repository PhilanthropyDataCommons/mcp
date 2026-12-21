import type { Logger } from '../logger.ts';
import type { PdcClient } from '../pdc/client.ts';
import type { McpServer } from '@modelcontextprotocol/server';

interface RequestContext {
	pdc: PdcClient;
	logger: Logger;
}

interface Registrable {
	name: string;
	register: (server: McpServer, context: RequestContext) => void;
}

interface ServiceRequirements {
	minVersion?: string;
	features?: readonly string[];
}

interface PdcModule {
	name: string;
	requiredScopes: readonly string[];
	requiresService?: ServiceRequirements;
	tools: readonly Registrable[];
	resources: readonly Registrable[];
	prompts: readonly Registrable[];
	skills: readonly string[];
}

export type { PdcModule, Registrable, RequestContext, ServiceRequirements };
