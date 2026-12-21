import { randomUUID } from 'node:crypto';

const CORRELATION_ID_HEADER = 'x-request-id';
const SAFE_CORRELATION_ID = /^[\w.:\-]{1,128}$/v;

const resolveCorrelationId = (
	incoming: string | string[] | undefined,
): string =>
	typeof incoming === 'string' && SAFE_CORRELATION_ID.test(incoming)
		? incoming
		: randomUUID();

export { CORRELATION_ID_HEADER, resolveCorrelationId };
