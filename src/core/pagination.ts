import { z } from 'zod';
import { ToolInputError } from './toolResults.ts';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

interface PageRequest {
	page: number;
	count: number;
}

const pageRequestSchema = z.object({
	page: z.number().int().min(1),
	count: z.number().int().min(1).max(MAX_PAGE_SIZE),
});

const paginationInputSchema = z.object({
	cursor: z
		.string()
		.optional()
		.describe('The nextCursor from a previous call, to fetch the next page.'),
	limit: z
		.number()
		.int()
		.min(1)
		.max(MAX_PAGE_SIZE)
		.optional()
		.describe(
			`How many items to return (default ${DEFAULT_PAGE_SIZE}). Ignored when cursor is given.`,
		),
});

const paginationOutputSchema = z.object({
	total: z.number().int().describe('How many items exist across all pages.'),
	nextCursor: z
		.string()
		.optional()
		.describe(
			'Pass as cursor to fetch the next page. Absent on the last page.',
		),
});

const encodeCursor = (pageRequest: PageRequest): string =>
	Buffer.from(JSON.stringify(pageRequest)).toString('base64url');

const decodeCursor = (cursor: string): PageRequest => {
	try {
		return pageRequestSchema.parse(
			JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')),
		);
	} catch {
		throw new ToolInputError(
			'The cursor is not valid. Call the tool again without a cursor to start from the first page.',
		);
	}
};

const toPageRequest = ({
	cursor,
	limit,
}: z.output<typeof paginationInputSchema>): PageRequest =>
	cursor === undefined
		? { page: 1, count: limit ?? DEFAULT_PAGE_SIZE }
		: decodeCursor(cursor);

const toPageQuery = ({
	page,
	count,
}: PageRequest): { _page: number; _count: number } => ({
	_page: page,
	_count: count,
});

const toPaginationOutput = (
	pageRequest: PageRequest,
	total: number,
): z.output<typeof paginationOutputSchema> =>
	pageRequest.page * pageRequest.count < total
		? {
				total,
				nextCursor: encodeCursor({
					page: pageRequest.page + 1,
					count: pageRequest.count,
				}),
			}
		: { total };

export {
	MAX_PAGE_SIZE,
	paginationInputSchema,
	paginationOutputSchema,
	toPageQuery,
	toPageRequest,
	toPaginationOutput,
};
