import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

const CORRELATION_ID_HEADER = 'x-request-id';
const SAFE_CORRELATION_ID = /^[\w.:\-]{1,128}$/v;

const correlationIdStorage = new AsyncLocalStorage<string>();

const resolveCorrelationId = (
	incoming: string | string[] | undefined,
): string =>
	typeof incoming === 'string' && SAFE_CORRELATION_ID.test(incoming)
		? incoming
		: randomUUID();

const getCorrelationId = (): string =>
	correlationIdStorage.getStore() ?? randomUUID();

const runWithCorrelationId = <T>(correlationId: string, callback: () => T): T =>
	correlationIdStorage.run(correlationId, callback);

export {
	CORRELATION_ID_HEADER,
	getCorrelationId,
	resolveCorrelationId,
	runWithCorrelationId,
};
