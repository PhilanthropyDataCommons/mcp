import { z } from 'zod';

const detailInputSchema = z.object({
	detail: z
		.enum(['summary', 'full'])
		.default('summary')
		.describe(
			'"summary" (the default) returns the fields most tasks need; "full" returns complete records.',
		),
});

type Detail = z.output<typeof detailInputSchema>['detail'];

const shapeRecords = <Full, Summary>(
	records: Full[],
	detail: Detail,
	summarize: (record: Full) => Summary,
): Array<Full | Summary> =>
	detail === 'full' ? records : records.map(summarize);

export { detailInputSchema, shapeRecords };
export type { Detail };
