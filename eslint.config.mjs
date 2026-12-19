import { FlatCompat } from '@eslint/eslintrc';
import { defineConfig, globalIgnores } from 'eslint/config';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default defineConfig([
  ...compat.extends('next/core-web-vitals'),
  {
    rules: { '@next/next/no-html-link-for-pages': 'off' },
    settings: { react: { version: '19.0' } },
  },
  globalIgnores(['**/.next/**', '**/node_modules/**', '**/test-results/**', '**/playwright-report/**', 'packages/db/generated/**']),
]);
