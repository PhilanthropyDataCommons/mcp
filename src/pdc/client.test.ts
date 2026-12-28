import { HTTP_STATUS } from '@pdc/http-status-codes';
import { describe, expect, it, vi } from 'vitest';
import { createPdcClient } from './client.ts';
import { PdcApiError, PdcUnavailableError } from './errors.ts';

const jsonResponse = (status: number, body: unknown): Response =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});

describe('createPdcClient', () => {
	it('sends the correlation ID and query to the API', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				jsonResponse(HTTP_STATUS.SUCCESSFUL.OK, { entries: [], total: 0 }),
			);
		const client = createPdcClient({
			baseUrl: new URL('http://api.test/v1'),
			correlationId: 'request-1',
			fetch: fetchMock,
		});

		const body = await client.get('/baseFields', {
			_page: 2,
			_count: 10,
			skipped: undefined,
		});

		expect(body).toEqual({ entries: [], total: 0 });
		const [url, init] = fetchMock.mock.calls[0] ?? [];
		expect(url).toEqual(
			new URL('http://api.test/v1/baseFields?_page=2&_count=10'),
		);
		expect(init?.headers).toMatchObject({ 'X-Request-Id': 'request-1' });
	});

	it('throws the status and service error body on failure', async () => {
		const client = createPdcClient({
			baseUrl: new URL('http://api.test'),
			correlationId: 'request-1',
			fetch: vi.fn<typeof fetch>().mockResolvedValue(
				jsonResponse(HTTP_STATUS.CLIENT_ERROR.BAD_REQUEST, {
					message: 'Bad',
					name: 'InputValidationError',
				}),
			),
		});

		const error: unknown = await client.get('/x').catch((e: unknown) => e);

		expect(error).toBeInstanceOf(PdcApiError);
		expect(error).toMatchObject({
			status: HTTP_STATUS.CLIENT_ERROR.BAD_REQUEST,
			body: { message: 'Bad' },
		});
	});

	it('tolerates an error body that is not a PDC error', async () => {
		const client = createPdcClient({
			baseUrl: new URL('http://api.test'),
			correlationId: 'request-1',
			fetch: vi.fn<typeof fetch>().mockResolvedValue(
				new Response('<html>', {
					status: HTTP_STATUS.SERVER_ERROR.BAD_GATEWAY,
				}),
			),
		});

		await expect(client.get('/x')).rejects.toMatchObject({
			status: HTTP_STATUS.SERVER_ERROR.BAD_GATEWAY,
			body: undefined,
		});
	});

	it('reports an unreachable service', async () => {
		const client = createPdcClient({
			baseUrl: new URL('http://api.test'),
			correlationId: 'request-1',
			fetch: vi
				.fn<typeof fetch>()
				.mockRejectedValue(new TypeError('fetch failed')),
		});

		await expect(client.get('/x')).rejects.toBeInstanceOf(PdcUnavailableError);
	});
});
