// Finds faults and tangles, not style: scripts/node_modules/.bin/eslint -c scripts/eslint.config.mjs js data cars scripts   (from the top of the repo)
// Who may import what: check-layout.mjs
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['lib/', 'data/joins.js', 'cars/*/data/joins.js', 'model-src/', 'dist/', '**/node_modules/'] },
  { files: ['**/*.js', '**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: { ...js.configs.recommended.rules, 'no-empty': 'off', 'no-useless-assignment': 'off', 'no-irregular-whitespace': 'off', 'no-useless-escape': 'off', 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] } },
  { files: ['js/**', 'moto/**'], languageOptions: { globals: { ...globals.browser } } },
  { files: ['scripts/**'], languageOptions: { globals: { ...globals.node, ...globals.browser, garage: 'readonly', openPages: 'readonly', fakeGet: 'readonly', fakeSet: 'readonly' } } },   // code inside g.evaluate() runs in the page
];
