import { z } from 'zod';
import { PdcApiError, PdcUnavailableError } from './errors.ts';
import type { PdcError } from '@pdc/sdk';

type QueryValue = string | number | boolean | undefined;

interface PdcClient {
	get: <T>(path: string, query?: Record<string, QueryValue>) => Promise<T>;
}

interface PdcClientOptions {
	baseUrl: URL;
	correlationId: string;
	fetch?: typeof fetch;
}

const pdcErrorSchema = z.object({
	message: z.string().optional(),
	name: z.string().optional(),
	details: z.array(z.unknown()).optional(),
});

const buildUrl = (
	baseUrl: URL,
	path: string,
	query: Record<string, QueryValue>,
): URL => {
	const base = baseUrl.href.endsWith('/') ? baseUrl.href : `${baseUrl.href}/`;
	const url = new URL(path.replace(/^\//v, ''), base);
	Object.entries(query).forEach(([key, value]) => {
		if (value !== undefined) {
			url.searchParams.set(key, String(value));
		}
	});
	return url;
};

const readErrorBody = async (
	response: Response,
): Promise<PdcError | undefined> => {
	const body: unknown = await response.json().catch(() => undefined);
	const parsed = pdcErrorSchema.safeParse(body);
	return parsed.success ? parsed.data : undefined;
};

const send = async (
	fetchImplementation: typeof fetch,
	url: URL,
	correlationId: string,
	path: string,
): Promise<Response> => {
	try {
		return await fetchImplementation(url, {
			headers: {
				Accept: 'application/json',
				'X-Request-Id': correlationId,
			},
		});
	} catch (error: unknown) {
		throw new PdcUnavailableError(path, { cause: error });
	}
};

const createPdcClient = ({
	baseUrl,
	correlationId,
	fetch: fetchImplementation = fetch,
}: PdcClientOptions): PdcClient => ({
	get: async <T>(
		path: string,
		query: Record<string, QueryValue> = {},
	): Promise<T> => {
		const response = await send(
			fetchImplementation,
			buildUrl(baseUrl, path, query),
			correlationId,
			path,
		);
		if (!response.ok) {
			throw new PdcApiError(
				response.status,
				await readErrorBody(response),
				path,
			);
		}
		/* eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion --
		 * Responses are typed by @pdc/sdk, which is generated from the same
		 * OpenAPI spec the service validates against.
		 */
		return (await response.json()) as T;
	},
});

export { createPdcClient };
export type { PdcClient };
