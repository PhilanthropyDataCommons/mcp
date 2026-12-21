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
			PORT: '70000',
			ALLOWED_HOSTNAMES: ' , ',
			LOG_LEVEL: 'verbose',
		});

		expect(() => loadConfig()).toThrow(
			/PORT[\s\S]*ALLOWED_HOSTNAMES[\s\S]*LOG_LEVEL/v,
		);
	});
});
