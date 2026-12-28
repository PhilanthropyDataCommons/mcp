import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from './config.ts';

const stubEnv = (values: Record<string, string | undefined>): void => {
	Object.entries(values).forEach(([name, value]) => {
		vi.stubEnv(name, value);
	});
};

describe('loadConfig', () => {
	beforeEach(() => {
		stubEnv({
			PDC_API_BASE_URL: 'https://api.example.org/v1',
			HOST: '0.0.0.0',
			PORT: '8080',
			ALLOWED_HOSTNAMES: 'mcp.example.org, localhost ,',
			LOG_LEVEL: 'debug',
		});
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('reads every setting from the environment', () => {
		expect(loadConfig()).toEqual({
			host: '0.0.0.0',
			port: 8080,
			pdcApiBaseUrl: new URL('https://api.example.org/v1'),
			allowedHostnames: ['mcp.example.org', 'localhost'],
			logLevel: 'debug',
		});
	});

	it('reports every missing variable at once', () => {
		stubEnv({ HOST: undefined, LOG_LEVEL: undefined });

		expect(() => loadConfig()).toThrow(/HOST.*LOG_LEVEL/v);
	});

	it('rejects a port that is not a whole number', () => {
		stubEnv({ PORT: ' ' });

		expect(() => loadConfig()).toThrow(/PORT/v);
	});

	it('reports every invalid value at once', () => {
		stubEnv({
			PDC_API_BASE_URL: 'ftp://api.example.org',
			PORT: '70000',
			ALLOWED_HOSTNAMES: ' , ',
			LOG_LEVEL: 'verbose',
		});

		expect(() => loadConfig()).toThrow(
			/PDC_API_BASE_URL[\s\S]*PORT[\s\S]*ALLOWED_HOSTNAMES[\s\S]*LOG_LEVEL/v,
		);
	});
});
