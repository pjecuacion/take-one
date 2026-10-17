import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'tests/unit/**/*.test.js',
      'tests/bugs/**/*.test.js',
      'tests/regression/**/*.test.js',
      'tests/integration/**/*.node.test.js',
    ],
    environment: 'node',
    testTimeout: 60_000,
  },
});
