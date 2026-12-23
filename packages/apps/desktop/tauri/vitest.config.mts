import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vitest/config';

const rawMarkdownPlugin = (): Plugin => ({
  name: 'open-md-raw-markdown',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('.md')) return null;
    return {
      code: `export default ${JSON.stringify(code)};`,
      map: null,
    };
  },
});

export default defineConfig({
  plugins: [rawMarkdownPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    testTimeout: 30000,
    server: {
      deps: {
        inline: [/marked/],
      },
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/components/**/*.{ts,tsx}',
        'src/data/**/*.{ts,tsx}',
        'src/hooks/**/*.{ts,tsx}',
        'src/lib/**/*.{ts,tsx}',
      ],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
