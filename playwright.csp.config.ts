import { defineConfig, devices } from '@playwright/test'

// Browser tests on a production build with the live security policy (ADR-0082): `npm run test:csp`. `vite preview` sends
// the enforced CSP from vercel.json (vite.config.ts). Demo mode; its own output folder, so `dist` is left alone.
const PORT = Number(process.env.CSP_PORT) || 5198
const OUT = 'dist-csp.local'

export default defineConfig({
  testDir: './tests/csp',
  outputDir: './test-results/csp',
  fullyParallel: true,
  workers: 2,
  timeout: 100_000,
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `npx vite build --outDir ${OUT} --emptyOutDir && npx vite preview --outDir ${OUT} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { VITE_DATA_MODE: 'demo', VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_ROOT_DOMAIN: '', VITE_MODEL_OPTIMIZATION: 'on', VITE_DEFAULT_LANG: 'en' },
  },
})
