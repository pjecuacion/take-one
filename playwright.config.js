import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/integration',
  testMatch: '**/*.e2e.test.js',
  workers: 1,
  timeout: 90_000,
  reporter: 'list',
});
