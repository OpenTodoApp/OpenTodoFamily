import { defineConfig } from '@playwright/test'

// Every story of the workbench, built: it shows without an error, and passes the accessibility rules.
export default defineConfig({
  testDir: 'stories-check',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://127.0.0.1:6190',
    viewport: { width: 390, height: 844 },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command:
      'npm run -s build-storybook && npx vite preview --outDir storybook-static --port 6190 --strictPort --host 127.0.0.1',
    port: 6190,
    timeout: 300_000,
    reuseExistingServer: false,
  },
})
