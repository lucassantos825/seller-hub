import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.test.ts', '**/*.test.tsx'],
    exclude: ['node_modules', 'dist', 'build', '.next', '.turbo', '**/*.e2e.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['packages/**/src/**', 'apps/web/src/lib/**', 'apps/web/src/app/api/**'],
      exclude: ['**/*.d.ts', '**/*.test.ts', '**/*.test.tsx', '**/*.e2e.ts', '**/mock*'],
      thresholds: {
        packages: {
          'margin-engine': { lines: 95, functions: 95, branches: 90, statements: 95 },
          shared: { lines: 80, functions: 80, branches: 70, statements: 80 },
        },
      },
    },
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: {
      '@seller-hub/shared': path.resolve(__dirname, 'packages/shared/src'),
      '@seller-hub/margin-engine': path.resolve(__dirname, 'packages/margin-engine/src'),
      '@seller-hub/ml-client': path.resolve(__dirname, 'packages/ml-client/src'),
      '@seller-hub/shopee-client': path.resolve(__dirname, 'packages/shopee-client/src'),
    },
  },
});