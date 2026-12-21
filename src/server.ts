import { createServer } from 'node:http';
import { performance } from 'node:perf_hooks';
import {
	hostHeaderValidation,
	originValidation,
	toNodeHandler,
} from '@modelcontextprotocol/node';
import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { HTTP_STATUS } from '@pdc/http-status-codes';
import { registerModules } from './core/registerModules.ts';
import {
	CORRELATION_ID_HEADER,
	getCorrelationId,
	resolveCorrelationId,
	runWithCorrelationId,
} from './correlationId.ts';
import { createPdcClient } from './pdc/client.ts';
import type { Config } from './config.ts';
import type { Logger } from './logger.ts';
import type { PdcModule } from './modules/types.ts';
import type { McpServerFactory } from '@modelcontextprotocol/server';
import type { Server } from 'node:http';

const SERVER_NAME = 'pdc-mcp';
const SERVER_VERSION = '0.0.0';
const MCP_PATH = '/mcp';

interface ServerDependencies {
	config: Config;
	logger: Logger;
	modules: readonly PdcModule[];
	fetch?: typeof fetch;
}

const createMcpServerFactory =
	({ config, logger, modules, fetch }: ServerDependencies): McpServerFactory =>
	() => {
		const correlationId = getCorrelationId();
		const server = new McpServer({
			name: SERVER_NAME,
			version: SERVER_VERSION,
		});
		registerModules(server, modules, {
			pdc: createPdcClient({
				baseUrl: config.pdcApiBaseUrl,
				correlationId,
				fetch,
			}),
			logger: logger.child({ correlationId }),
		});
		return server;
	};

const createHttpServer = (dependencies: ServerDependencies): Server => {
	const { config, logger } = dependencies;
	const handleMcpRequest = toNodeHandler(
		createMcpHandler(createMcpServerFactory(dependencies), {
			logger,
			onerror: (error) => {
				logger.error(
					{ err: error, correlationId: getCorrelationId() },
					'MCP request error',
				);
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
		void runWithCorrelationId(correlationId, async () => {
			await handleMcpRequest(req, res);
		});
	});
};

export { createHttpServer, MCP_PATH };
