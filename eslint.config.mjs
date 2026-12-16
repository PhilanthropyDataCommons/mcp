import { defineConfig } from 'eslint/config';
import biffud from '@biffud/eslint-config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default defineConfig([
	...biffud,
	prettier,
	{
		languageOptions: {
			globals: {
				...globals.node,
			},
		},
	},
	{
		files: ['**/*test.ts'],
		rules: {
			// Forcing return type definitions in our ad-hoc test functions is not worth
			// the added effort / verbosity.
			'@typescript-eslint/explicit-function-return-type': 'off',

			// Tests use hard coded numbers in lots of places, and that's OK for now.
			'no-magic-numbers': 'off',

			// Vitest hoists mock statements, so sometimes we need to define mock functions
			// that are used in mocks BEFORE the import block.
			'import/first': 'off',

			// Comprehensive test files can be very long, and a line limit is not
			// useful in this context.
			'max-lines': 'off',

			// Tests are already 2-3 levels deep in nested callbacks, so we update this rule to 5 instead of 3.
			'max-nested-callbacks': ['error', 5],
		},
	},
]);
