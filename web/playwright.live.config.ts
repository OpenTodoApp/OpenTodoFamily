import { defineConfig } from '@playwright/test'

// The app on a real server and a real OpenTodo; each test has a home of its own.
export default defineConfig({
  testDir: 'e2e-live',
  globalSetup: './e2e-live/house.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 8000 },
  use: {
    channel: 'chromium', // the whole browser: the smaller one for tests refuses notifications
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    contextOptions: { reducedMotion: 'reduce' }, // as in playwright.config.ts
    trace: 'retain-on-failure',
  },
})
