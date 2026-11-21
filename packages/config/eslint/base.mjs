import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** Базовый ESLint-конфиг для TypeScript-пакетов (без фреймворков). */
export default defineConfig([
  globalIgnores(['**/dist/**', '**/.turbo/**', '**/node_modules/**', '**/generated/**']),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
]);
