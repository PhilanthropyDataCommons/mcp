import { createServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import {
	hostHeaderValidation,
	originValidation,
	toNodeHandler,
} from '@modelcontextprotocol/node';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { HTTP_STATUS } from '@pdc/http-status-codes';
import { z } from 'zod';
import {
	CORRELATION_ID_HEADER,
	resolveCorrelationId,
} from './correlationId.ts';
import type { Config } from './config.ts';
import type { Logger } from './logger.ts';
import type { Server } from 'node:http';

const SERVER_NAME = 'pdc-mcp';
const SERVER_VERSION = '0.0.0';
const MCP_PATH = '/mcp';

const createMcpServer = (): McpServer => {
	const server = new McpServer({
		name: SERVER_NAME,
		version: SERVER_VERSION,
	});
	server.registerTool(
		'pdc_check_health',
		{
			title: 'Check server health',
			description:
				'Confirm that the PDC MCP server is up and answering tool calls.',
			outputSchema: z.object({ status: z.literal('ok') }),
			annotations: {
				readOnlyHint: true,
				idempotentHint: true,
				openWorldHint: false,
			},
		},
		() => {
			const output = { status: 'ok' as const };
			return {
				content: [{ type: 'text', text: JSON.stringify(output) }],
				structuredContent: output,
			};
		},
	);
	return server;
};

interface ServerDependencies {
	config: Config;
	logger: Logger;
}

const createHttpServer = ({ config, logger }: ServerDependencies): Server => {
	const handleMcpRequest = toNodeHandler(
		createMcpHandler(createMcpServer, {
			logger,
			onerror: (error) => {
				logger.error({ err: error }, 'MCP request error');
			},
		}),
	);
	const validateHost = hostHeaderValidation(config.allowedHostnames);
	const validateOrigin = originValidation(config.allowedHostnames);

	return createServer((req, res) => {
		const startedAt = performance.now();
		const correlationId = resolveCorrelationId(
			req.headers[CORRELATION_ID_HEADER],
		);
		res.setHeader(CORRELATION_ID_HEADER, correlationId);
		res.on('finish', () => {
			logger.info(
				{
					correlationId,
					method: req.method,
					url: req.url,
					status: res.statusCode,
					durationMs: performance.now() - startedAt,
				},
				'HTTP request',
			);
		});

		const { pathname } = new URL(req.url ?? '/', 'http://localhost');
		if (pathname !== MCP_PATH) {
			res.writeHead(HTTP_STATUS.CLIENT_ERROR.NOT_FOUND).end();
			return;
		}
		if (!validateHost(req, res) || !validateOrigin(req, res)) {
			return;
		}
		void handleMcpRequest(req, res);
	});
};

export { createHttpServer, MCP_PATH };
