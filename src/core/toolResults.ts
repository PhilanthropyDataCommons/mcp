import { HTTP_STATUS } from '@pdc/http-status-codes';
import { PdcApiError, PdcUnavailableError } from '../pdc/errors.ts';
import type { CallToolResult } from '@modelcontextprotocol/server';

class ToolInputError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ToolInputError';
	}
}

const toolSuccess = <T extends Record<string, unknown>>(
	structuredContent: T,
): { content: [{ type: 'text'; text: string }]; structuredContent: T } => ({
	content: [{ type: 'text', text: JSON.stringify(structuredContent) }],
	structuredContent,
});

const toolError = (message: string): CallToolResult => ({
	isError: true,
	content: [{ type: 'text', text: message }],
});

const describeRejection = (error: PdcApiError): string => {
	const reason = error.body?.message ?? 'no reason was given';
	const details =
		error.body?.details === undefined || error.body.details.length === 0
			? ''
			: ` Details: ${JSON.stringify(error.body.details)}`;
	return `PDC rejected the request: ${reason}.${details} Check the arguments and try again.`;
};

const REJECTION_STATUSES: ReadonlySet<number> = new Set([
	HTTP_STATUS.CLIENT_ERROR.BAD_REQUEST,
	HTTP_STATUS.CLIENT_ERROR.UNPROCESSABLE_CONTENT,
]);
const ACCESS_DENIED_STATUSES: ReadonlySet<number> = new Set([
	HTTP_STATUS.CLIENT_ERROR.UNAUTHORIZED,
	HTTP_STATUS.CLIENT_ERROR.FORBIDDEN,
]);
const NOT_FOUND_STATUS: number = HTTP_STATUS.CLIENT_ERROR.NOT_FOUND;
const LOWEST_SERVER_ERROR_STATUS: number =
	HTTP_STATUS.SERVER_ERROR.INTERNAL_SERVER_ERROR;

const describeApiError = (error: PdcApiError): string => {
	if (REJECTION_STATUSES.has(error.status)) {
		return describeRejection(error);
	}
	if (ACCESS_DENIED_STATUSES.has(error.status)) {
		return 'You do not have access to the requested PDC data.';
	}
	if (error.status === NOT_FOUND_STATUS) {
		return 'PDC found nothing matching the request. Check any identifiers and try again.';
	}
	return error.status >= LOWEST_SERVER_ERROR_STATUS
		? 'The PDC service failed to handle the request. Try again later.'
		: `The PDC service responded with an unexpected status (${error.status}).`;
};

const toToolErrorResult = (error: unknown): CallToolResult | undefined => {
	if (error instanceof ToolInputError) {
		return toolError(error.message);
	}
	if (error instanceof PdcApiError) {
		return toolError(describeApiError(error));
	}
	if (error instanceof PdcUnavailableError) {
		return toolError('The PDC service could not be reached. Try again later.');
	}
	return undefined;
};

export { ToolInputError, toolSuccess, toToolErrorResult };
