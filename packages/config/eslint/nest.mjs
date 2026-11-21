import { defineConfig } from 'eslint/config';
import globals from 'globals';

import base from './base.mjs';

/** ESLint-конфиг для NestJS-приложения. */
export default defineConfig([
  ...base,
  {
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
]);
