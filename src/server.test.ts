import { once } from 'node:events';
import {
	Client,
	StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { HTTP_STATUS } from '@pdc/http-status-codes';
import { pino } from 'pino';
import { describe, expect, it, onTestFinished } from 'vitest';
import { z } from 'zod';
import { modules } from './modules/index.ts';
import { createHttpServer, MCP_PATH } from './server.ts';
import type { Logger } from './logger.ts';

const logEntrySchema = z.object({ msg: z.string() }).loose();

interface TestServerOptions {
	allowedHostnames?: string[];
	logger?: Logger;
}

const startServer = async ({
	allowedHostnames = ['127.0.0.1'],
	logger = pino({ level: 'silent' }),
}: TestServerOptions = {}): Promise<URL> => {
	const server = createHttpServer({
		config: {
			host: '127.0.0.1',
			port: 0,
			allowedHostnames,
			logLevel: 'silent',
		},
		logger,
		modules,
	});
	server.listen(0, '127.0.0.1');
	await once(server, 'listening');
	onTestFinished(async () => {
		await server[Symbol.asyncDispose]();
	});
	const address = server.address();
	if (address === null || typeof address === 'string') {
		throw new Error('The test server is not listening on a TCP port.');
	}
	return new URL(`http://127.0.0.1:${address.port}`);
};

const connect = async (
	baseUrl: URL,
	mode: 'auto' | 'legacy',
): Promise<Client> => {
	const client = new Client(
		{ name: 'test', version: '1.0.0' },
		{ versionNegotiation: { mode } },
	);
	await client.connect(
		new StreamableHTTPClientTransport(new URL(MCP_PATH, baseUrl), {
			requestInit: { headers: { 'X-Request-Id': 'test-correlation' } },
		}),
	);
	onTestFinished(async () => {
		await client.close();
	});
	return client;
};

describe.each(['auto', 'legacy'] as const)('MCP server (%s client)', (mode) => {
	it('negotiates the expected protocol revision', async () => {
		const client = await connect(await startServer(), mode);

		expect(client.getNegotiatedProtocolVersion()).toBe(
			mode === 'auto' ? '2026-07-28' : '2025-11-25',
		);
	});

	it('reports that the server is healthy', async () => {
		const client = await connect(await startServer(), mode);

		const result = await client.callTool({
			name: 'pdc_check_health',
			arguments: {},
		});

		expect(result.structuredContent).toEqual({ status: 'ok' });
	});

	it('logs each tool call with its correlation ID', async () => {
		const lines: string[] = [];
		const logger = pino(
			{ level: 'info' },
			{
				write: (line: string) => {
					lines.push(line);
				},
			},
		);
		const client = await connect(await startServer({ logger }), mode);

		await client.callTool({ name: 'pdc_check_health', arguments: {} });

		const toolCallLogs = lines
			.map((line) => logEntrySchema.parse(JSON.parse(line)))
			.filter(({ msg }) => msg === 'Tool call');
		expect(toolCallLogs).toEqual([
			expect.objectContaining({
				correlationId: 'test-correlation',
				tool: 'pdc_check_health',
				outcome: 'success',
			}),
		]);
	});
});

describe('HTTP server', () => {
	it('answers other paths with 404', async () => {
		const baseUrl = await startServer();

		const response = await fetch(new URL('/other', baseUrl));

		expect(response.status).toBe(HTTP_STATUS.CLIENT_ERROR.NOT_FOUND);
	});

	it('rejects requests for a host that is not allowed', async () => {
		const baseUrl = await startServer({ allowedHostnames: ['localhost'] });

		const response = await fetch(new URL(MCP_PATH, baseUrl), {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: '{}',
		});

		expect(response.status).toBe(HTTP_STATUS.CLIENT_ERROR.FORBIDDEN);
	});

	it('echoes the correlation ID', async () => {
		const baseUrl = await startServer();

		const response = await fetch(new URL('/other', baseUrl), {
			headers: { 'X-Request-Id': 'abc' },
		});

		expect(response.headers.get('x-request-id')).toBe('abc');
	});
});
