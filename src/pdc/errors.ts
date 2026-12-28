import type { PdcError } from '@pdc/sdk';

class PdcApiError extends Error {
	readonly status: number;

	readonly body: PdcError | undefined;

	constructor(status: number, body: PdcError | undefined, path: string) {
		super(`PDC API responded ${status} to ${path}`);
		this.name = 'PdcApiError';
		this.status = status;
		this.body = body;
	}
}

class PdcUnavailableError extends Error {
	constructor(path: string, options: ErrorOptions) {
		super(`PDC API could not be reached for ${path}`, options);
		this.name = 'PdcUnavailableError';
	}
}

export { PdcApiError, PdcUnavailableError };
