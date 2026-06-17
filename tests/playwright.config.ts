import { defineConfig, devices } from '@playwright/test'
import path from 'path'

export default defineConfig({
  testDir: './e2e',
  outputDir: './evidencias/artifacts',
  fullyParallel: false,
  retries: 0,
  timeout: 60000,
  reporter: [
    ['html', { outputFolder: './evidencias/report', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'http://localhost:19006',
    screenshot: 'on',
    video: 'off',
    trace: 'off',
    actionTimeout: 25000,
    navigationTimeout: 40000,
    viewport: { width: 390, height: 844 },
  },
  projects: [
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'npx expo start --web --port 19006',
    cwd: path.resolve(__dirname, '..'),
    url: 'http://localhost:19006',
    reuseExistingServer: false,
    timeout: 180000,
    env: {
      ...process.env,
      CI: 'true',
    },
  },
})
