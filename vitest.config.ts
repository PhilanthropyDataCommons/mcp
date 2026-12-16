import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/**/*.test.ts'],
		silent: true,
		passWithNoTests: true,
		coverage: {
			include: ['src/**/*.ts'],
		},
	},
});
