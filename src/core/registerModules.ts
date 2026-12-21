import type { PdcModule, RequestContext } from '../modules/types.ts';
import type { McpServer } from '@modelcontextprotocol/server';

const registerModules = (
	server: McpServer,
	modules: readonly PdcModule[],
	context: RequestContext,
): void => {
	modules
		.flatMap((module) => [
			...module.tools,
			...module.resources,
			...module.prompts,
		])
		.forEach((registrable) => {
			registrable.register(server, context);
		});
};

export { registerModules };
