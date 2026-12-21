import { pino } from 'pino';
import { requireEnv } from 'require-env-variable';
import { z } from 'zod';

const MAX_PORT = 65535;
const LOG_LEVELS = [...Object.keys(pino.levels.values), 'silent'];

const splitList = (value: string): string[] =>
	value
		.split(',')
		.map((item) => item.trim())
		.filter((item) => item !== '');

const environmentSchema = z.object({
	HOST: z.string(),
	PORT: z
		.string()
		.regex(/^\d+$/v, 'Must be a whole number')
		.transform(Number)
		.pipe(z.number().max(MAX_PORT)),
	ALLOWED_HOSTNAMES: z
		.string()
		.transform(splitList)
		.pipe(z.array(z.string()).min(1, 'Must list at least one hostname')),
	LOG_LEVEL: z.string().refine((level) => LOG_LEVELS.includes(level), {
		error: `Must be one of: ${LOG_LEVELS.join(', ')}`,
	}),
});

interface Config {
	host: string;
	port: number;
	allowedHostnames: string[];
	logLevel: string;
}

const loadConfig = (): Config => {
	const result = environmentSchema.safeParse(
		requireEnv('HOST', 'PORT', 'ALLOWED_HOSTNAMES', 'LOG_LEVEL'),
	);
	if (!result.success) {
		throw new Error(
			`Invalid environment variables:\n${z.prettifyError(result.error)}`,
		);
	}
	const {
		data: { HOST, PORT, ALLOWED_HOSTNAMES, LOG_LEVEL },
	} = result;
	return {
		host: HOST,
		port: PORT,
		allowedHostnames: ALLOWED_HOSTNAMES,
		logLevel: LOG_LEVEL,
	};
};

export { loadConfig };
export type { Config };
