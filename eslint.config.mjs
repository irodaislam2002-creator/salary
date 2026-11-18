import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'next-env.d.ts',
    'playwright-report/**',
    'test-results/**',
  ]),
  {
    // UI-компоненты не должны ходить в БД напрямую: данные приходят пропсами из серверных
    // страниц, мутации — только через server actions (там проверяется сессия).
    files: ['src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/server/db',
                '@/server/db/*',
                '@/server/services/*',
                '@/server/queries/*',
                '@/lib/auth',
                '@/lib/session',
              ],
              allowTypeImports: true,
              message:
                'Компоненты не обращаются к БД и серверным модулям напрямую — только через props и server actions.',
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
