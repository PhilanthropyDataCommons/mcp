import { z } from 'zod';
import { defineTool } from '../../core/defineTool.ts';

const checkHealth = defineTool({
	name: 'pdc_check_health',
	title: 'Check server health',
	description:
		'Confirm that the PDC MCP server is up and answering tool calls.',
	inputSchema: z.object({}),
	outputSchema: z.object({ status: z.literal('ok') }),
	annotations: {
		readOnlyHint: true,
		idempotentHint: true,
		openWorldHint: false,
	},
	handler: () => ({ status: 'ok' as const }),
});

export { checkHealth };
