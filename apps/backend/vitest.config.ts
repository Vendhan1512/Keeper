import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.mjs'],
    alias: [
      // Workspace package sub-path aliases (must be listed before base package aliases)
      { find: /^@keeperhub\/core\/(.*)$/, replacement: resolve(import.meta.dirname, '../../packages/keeperhub/src/$1') },
      { find: /^@keeperhub\/sdk\/(.*)$/, replacement: resolve(import.meta.dirname, '../../packages/keeperhub/src/$1') },
      { find: /^@keeperhub\/ai\/(.*)$/, replacement: resolve(import.meta.dirname, '../../packages/ai/src/$1') },
      // Base package aliases
      { find: '@keeperhub/sdk', replacement: resolve(import.meta.dirname, '../../packages/keeperhub/src/index.ts') },
      { find: '@keeperhub/core', replacement: resolve(import.meta.dirname, '../../packages/keeperhub/src/index.ts') },
      { find: '@keeperhub/ai', replacement: resolve(import.meta.dirname, '../../packages/ai/src/index.ts') },
      { find: '@keeperhub/blockchain', replacement: resolve(import.meta.dirname, '../../packages/blockchain/src/index.ts') },
    ],
  },
});
