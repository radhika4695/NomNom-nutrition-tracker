import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: {
    'import.meta.env.VITE_GEMINI_API_KEY': JSON.stringify(undefined),
    'import.meta.env.VITE_USDA_API_KEY': JSON.stringify(undefined),
    'import.meta.env.VITE_GEMINI_MODEL': JSON.stringify(undefined),
  },
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
  },
})