import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@app': resolve(rootDir, 'src/app'),
    },
  },
  test: {
    setupFiles: ['src/test-setup.ts', 'src/test-storage-setup.ts'],
  },
});
