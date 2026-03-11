import { defineWorkspace } from 'vitest/config';

export default defineWorkspace([
  {
    test: {
      name: 'shared',
      root: 'packages/shared',
      include: ['tests/**/*.test.ts'],
    },
  },
  {
    test: {
      name: 'api',
      root: 'packages/api',
      include: ['tests/unit/**/*.test.ts'],
    },
  },
  {
    test: {
      name: 'api-integration',
      root: 'packages/api',
      include: ['tests/api/**/*.test.ts'],
    },
  },
  {
    test: {
      name: 'worker',
      root: 'packages/worker',
      include: ['tests/**/*.test.ts'],
    },
  },
  {
    test: {
      name: 'e2e',
      root: '.',
      include: ['tests/e2e/**/*.test.ts'],
    },
  },
]);
