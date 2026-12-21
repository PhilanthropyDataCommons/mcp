import { createServer } from 'node:http';
import {
	hostHeaderValidation,
	originValidation,
	toNodeHandler,
} from '@modelcontextprotocol/node';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { HTTP_STATUS } from '@pdc/http-status-codes';
import { z } from 'zod';
import type { Config } from './config.ts';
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
}

const createHttpServer = ({ config }: ServerDependencies): Server => {
	const handleMcpRequest = toNodeHandler(createMcpHandler(createMcpServer));
	const validateHost = hostHeaderValidation(config.allowedHostnames);
	const validateOrigin = originValidation(config.allowedHostnames);

	return createServer((req, res) => {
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
