import { describe, expect, it } from 'vitest';
import { resolveCorrelationId } from './correlationId.ts';

const UUID = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/v;

describe('resolveCorrelationId', () => {
	it('keeps a safe incoming ID', () => {
		expect(resolveCorrelationId('abc-123.x:y_z')).toBe('abc-123.x:y_z');
	});

	it.each([
		['missing', undefined],
		['repeated', ['a', 'b']],
		['unsafe', 'bad id\nInjected: header'],
		['too long', 'a'.repeat(129)],
	])('generates a new ID when the incoming one is %s', (_label, incoming) => {
		expect(resolveCorrelationId(incoming)).toMatch(UUID);
	});
});
