import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: 'portfolio.spec.js',
  use: { baseURL: 'http://127.0.0.1:4173', channel: 'chrome', reducedMotion: 'reduce' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    env: { VITE_VISIT_KEY: 'test' },
    url: 'http://127.0.0.1:4173',
  },
})
