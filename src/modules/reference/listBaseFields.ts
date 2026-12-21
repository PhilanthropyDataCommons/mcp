import { BaseField } from '@pdc/sdk';
import { z } from 'zod';
import { defineTool } from '../../core/defineTool.ts';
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
		'List PDC base fields: the shared vocabulary PDC uses to describe data about changemakers and proposals.',
	inputSchema: z.object({}),
	outputSchema: z.object({
		baseFields: z.array(baseFieldSchema),
		total: z.number().int(),
	}),
	annotations: {
		readOnlyHint: true,
		idempotentHint: true,
		openWorldHint: false,
	},
	handler: async (_input, { pdc }) => {
		const bundle = await pdc.get<BaseFieldBundle>('/baseFields');
		return {
			baseFields: bundle.entries.filter(
				(baseField) =>
					baseField.sensitivityClassification !==
					BaseField.SensitivityClassificationEnum.Forbidden,
			),
			total: bundle.total,
		};
	},
});

export { listBaseFields };
