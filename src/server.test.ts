import { once } from 'node:events';
import {
	Client,
	StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';
import { HTTP_STATUS } from '@pdc/http-status-codes';
import { pino } from 'pino';
import { describe, expect, it, onTestFinished } from 'vitest';
import { createHttpServer, MCP_PATH } from './server.ts';

const startServer = async (allowedHostnames = ['127.0.0.1']): Promise<URL> => {
	const server = createHttpServer({
		config: {
			host: '127.0.0.1',
			port: 0,
			allowedHostnames,
			logLevel: 'silent',
		},
		logger: pino({ level: 'silent' }),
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
		new StreamableHTTPClientTransport(new URL(MCP_PATH, baseUrl)),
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
});

describe('HTTP server', () => {
	it('answers other paths with 404', async () => {
		const baseUrl = await startServer();

		const response = await fetch(new URL('/other', baseUrl));

		expect(response.status).toBe(HTTP_STATUS.CLIENT_ERROR.NOT_FOUND);
	});

	it('rejects requests for a host that is not allowed', async () => {
		const baseUrl = await startServer(['localhost']);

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
