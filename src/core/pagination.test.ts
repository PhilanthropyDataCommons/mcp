import { describe, expect, it } from 'vitest';
import {
	MAX_PAGE_SIZE,
	toPageQuery,
	toPageRequest,
	toPaginationOutput,
} from './pagination.ts';
import { ToolInputError } from './toolResults.ts';

describe('pagination', () => {
	it('starts on the first page with the default size', () => {
		expect(toPageRequest({})).toEqual({ page: 1, count: 20 });
	});

	it('uses the requested limit', () => {
		expect(toPageRequest({ limit: 5 })).toEqual({ page: 1, count: 5 });
	});

	it('maps a page request to PDC query parameters', () => {
		expect(toPageQuery({ page: 3, count: 10 })).toEqual({
			_page: 3,
			_count: 10,
		});
	});

	it('returns a cursor that resumes on the next page', () => {
		const output = toPaginationOutput({ page: 1, count: 10 }, 25);
		expect(output.total).toBe(25);
		expect(output.nextCursor).toBeDefined();
		expect(toPageRequest({ cursor: output.nextCursor, limit: 99 })).toEqual({
			page: 2,
			count: 10,
		});
	});

	it('omits the cursor on the last page', () => {
		expect(toPaginationOutput({ page: 3, count: 10 }, 25)).toEqual({
			total: 25,
		});
	});

	it.each([
		['not base64 JSON', 'not-a-cursor'],
		[
			'over the page size cap',
			Buffer.from(
				JSON.stringify({ page: 1, count: MAX_PAGE_SIZE + 1 }),
			).toString('base64url'),
		],
	])('rejects a cursor that is %s', (_label, cursor) => {
		expect(() => toPageRequest({ cursor })).toThrow(ToolInputError);
	});
});
