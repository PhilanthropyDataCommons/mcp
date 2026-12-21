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
import type { BaseFieldBundle } from '@pdc/sdk';

const baseFieldSchema = z
	.object({
		shortCode: z.string(),
		label: z.string(),
		description: z.string(),
		dataType: z.string(),
		category: z.string(),
		sensitivityClassification: z.string(),
	})
	.loose();

const listBaseFields = defineTool({
	name: 'pdc_list_base_fields',
	title: 'List PDC base fields',
	description:
		'List PDC base fields: the shared vocabulary PDC uses to describe data about changemakers and proposals. Returns one page at a time; pass nextCursor back as cursor for the next page.',
	inputSchema: paginationInputSchema,
	outputSchema: paginationOutputSchema.extend({
		baseFields: z.array(baseFieldSchema),
	}),
	annotations: {
		readOnlyHint: true,
		idempotentHint: true,
		openWorldHint: false,
	},
	handler: async ({ cursor, limit }, { pdc }) => {
		const pageRequest = toPageRequest({ cursor, limit });
		const bundle = await pdc.get<BaseFieldBundle>(
			'/baseFields',
			toPageQuery(pageRequest),
		);
		return {
			baseFields: bundle.entries.filter(
				(baseField) =>
					baseField.sensitivityClassification !==
					BaseField.SensitivityClassificationEnum.Forbidden,
			),
			...toPaginationOutput(pageRequest, bundle.total),
		};
	},
});

export { listBaseFields };
