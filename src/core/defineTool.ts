import { performance } from 'node:perf_hooks';
import { toolSuccess, toToolErrorResult } from './toolResults.ts';
import type { Registrable, RequestContext } from '../modules/types.ts';
import type {
	CallToolResult,
	ToolAnnotations,
} from '@modelcontextprotocol/server';
import type { z } from 'zod';

interface ToolDefinition<
	Input extends z.ZodObject,
	Output extends z.ZodObject,
> {
	name: string;
	title: string;
	description: string;
	inputSchema: Input;
	outputSchema: Output;
	annotations: ToolAnnotations;
	handler: (
		input: z.output<Input>,
		context: RequestContext,
	) => z.input<Output> | Promise<z.input<Output>>;
}

const runTool = async <Input extends z.ZodObject, Output extends z.ZodObject>(
	definition: ToolDefinition<Input, Output>,
	input: z.output<Input>,
	context: RequestContext,
): Promise<CallToolResult> => {
	const startedAt = performance.now();
	const logger = context.logger.child({ tool: definition.name });
	const durationMs = (): number => performance.now() - startedAt;
	try {
		const output = await definition.handler(input, context);
		logger.info({ outcome: 'success', durationMs: durationMs() }, 'Tool call');
		return toolSuccess(output);
	} catch (error: unknown) {
		const errorResult = toToolErrorResult(error);
		if (errorResult === undefined) {
			logger.error(
				{ err: error, durationMs: durationMs() },
				'Tool call failed',
			);
			throw error;
		}
		logger.warn(
			{ outcome: 'error', err: error, durationMs: durationMs() },
			'Tool call',
		);
		return errorResult;
	}
};

const defineTool = <Input extends z.ZodObject, Output extends z.ZodObject>(
	definition: ToolDefinition<Input, Output>,
): Registrable => {
	const inputSchema: z.ZodObject = definition.inputSchema;
	const outputSchema: z.ZodObject = definition.outputSchema;
	return {
		name: definition.name,
		register: (server, context): void => {
			server.registerTool(
				definition.name,
				{
					title: definition.title,
					description: definition.description,
					inputSchema,
					outputSchema,
					annotations: definition.annotations,
				},
				async (input): Promise<CallToolResult> =>
					await runTool(
						definition,
						definition.inputSchema.parse(input),
						context,
					),
			);
		},
	};
};

export { defineTool };
