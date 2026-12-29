import { defineConfig } from '@playwright/test'

const external = process.env.BASE_URL
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: external ?? 'http://127.0.0.1:5190',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    // The fade between places keeps the old screen for one more frame, where a test would still find its buttons. The
    // fade has a test of its own (house.spec.ts).
    contextOptions: { reducedMotion: 'reduce' },
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: external
    ? undefined
    : {
        command:
          'npx vite build --mode demo --outDir dist-demo && npx vite preview --outDir dist-demo --port 5190 --strictPort --host 127.0.0.1',
        port: 5190,
        reuseExistingServer: false,
      },
})
