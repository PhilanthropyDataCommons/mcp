import { describe, expect, it } from 'vitest';
import { toolSuccess } from './toolResults.ts';

describe('toolSuccess', () => {
	it('returns structured content and the same JSON as text', () => {
		expect(toolSuccess({ a: 1 })).toEqual({
			content: [{ type: 'text', text: '{"a":1}' }],
			structuredContent: { a: 1 },
		});
	});
});
