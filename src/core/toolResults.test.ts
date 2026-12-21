import { HTTP_STATUS } from '@pdc/http-status-codes';
import { describe, expect, it } from 'vitest';
import { PdcApiError, PdcUnavailableError } from '../pdc/errors.ts';
import {
	ToolInputError,
	toolSuccess,
	toToolErrorResult,
} from './toolResults.ts';

const textOf = (error: unknown): string | undefined => {
	const content = toToolErrorResult(error)?.content[0];
	return content?.type === 'text' ? content.text : undefined;
};

describe('toolSuccess', () => {
	it('returns structured content and the same JSON as text', () => {
		expect(toolSuccess({ a: 1 })).toEqual({
			content: [{ type: 'text', text: '{"a":1}' }],
			structuredContent: { a: 1 },
		});
	});
});

describe('toToolErrorResult', () => {
	it('marks results as errors', () => {
		expect(
			toToolErrorResult(
				new PdcApiError(HTTP_STATUS.CLIENT_ERROR.FORBIDDEN, undefined, '/x'),
			),
		).toEqual({
			isError: true,
			content: [
				{
					type: 'text',
					text: 'You do not have access to the requested PDC data.',
				},
			],
		});
	});

	it('passes input errors through unchanged', () => {
		expect(textOf(new ToolInputError('Bad cursor'))).toBe('Bad cursor');
	});

	it('explains validation failures with the service message and details', () => {
		const text = textOf(
			new PdcApiError(
				HTTP_STATUS.CLIENT_ERROR.BAD_REQUEST,
				{ message: 'Invalid request body', details: [{ field: 'x' }] },
				'/x',
			),
		);
		expect(text).toContain('Invalid request body');
		expect(text).toContain('"field":"x"');
	});

	it.each([
		HTTP_STATUS.CLIENT_ERROR.UNAUTHORIZED,
		HTTP_STATUS.CLIENT_ERROR.FORBIDDEN,
	])('reports %i as lack of access without suggesting more', (status) => {
		expect(textOf(new PdcApiError(status, undefined, '/x'))).toBe(
			'You do not have access to the requested PDC data.',
		);
	});

	it('reports missing records', () => {
		expect(
			textOf(
				new PdcApiError(HTTP_STATUS.CLIENT_ERROR.NOT_FOUND, undefined, '/x'),
			),
		).toContain('found nothing');
	});

	it('reports service failures', () => {
		expect(
			textOf(
				new PdcApiError(
					HTTP_STATUS.SERVER_ERROR.SERVICE_UNAVAILABLE,
					undefined,
					'/x',
				),
			),
		).toContain('Try again later');
	});

	it('reports an unreachable service', () => {
		expect(
			textOf(new PdcUnavailableError('/x', { cause: new Error('refused') })),
		).toContain('could not be reached');
	});

	it('leaves unexpected errors to the caller', () => {
		expect(toToolErrorResult(new Error('bug'))).toBeUndefined();
	});
});
