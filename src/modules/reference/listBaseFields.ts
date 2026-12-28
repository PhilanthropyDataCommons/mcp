import { BaseField } from '@pdc/sdk';
import { z } from 'zod';
import { defineTool } from '../../core/defineTool.ts';
import {
	paginationInputSchema,
	paginationOutputSchema,
	toPageQuery,
	toPageRequest,
	toPaginationOutput,
} from '../../core/pagination.ts';
import { detailInputSchema, shapeRecords } from '../../core/responseShaping.ts';
import type { BaseFieldBundle } from '@pdc/sdk';

const baseFieldSummarySchema = z
	.object({
		shortCode: z.string(),
		label: z.string(),
		description: z.string(),
		dataType: z.string(),
		category: z.string(),
		sensitivityClassification: z.string(),
	})
	.loose();

const summarizeBaseField = ({
	shortCode,
	label,
	description,
	dataType,
	category,
	sensitivityClassification,
}: BaseField): z.input<typeof baseFieldSummarySchema> => ({
	shortCode,
	label,
	description,
	dataType,
	category,
	sensitivityClassification,
});

const listBaseFields = defineTool({
	name: 'pdc_list_base_fields',
	title: 'List PDC base fields',
	description:
		'List PDC base fields: the shared vocabulary PDC uses to describe data about changemakers and proposals. Returns one page at a time; pass nextCursor back as cursor for the next page. Use detail "full" for localizations and freshness settings.',
	inputSchema: paginationInputSchema.extend(detailInputSchema.shape),
	outputSchema: paginationOutputSchema.extend({
		baseFields: z.array(baseFieldSummarySchema),
	}),
	annotations: {
		readOnlyHint: true,
		idempotentHint: true,
		openWorldHint: false,
	},
	handler: async ({ cursor, limit, detail }, { pdc }) => {
		const pageRequest = toPageRequest({ cursor, limit });
		const bundle = await pdc.get<BaseFieldBundle>(
			'/baseFields',
			toPageQuery(pageRequest),
		);
		const visible = bundle.entries.filter(
			(baseField) =>
				baseField.sensitivityClassification !==
				BaseField.SensitivityClassificationEnum.Forbidden,
		);
		return {
			baseFields: shapeRecords(visible, detail, summarizeBaseField),
			...toPaginationOutput(pageRequest, bundle.total),
		};
	},
});

export { listBaseFields };
