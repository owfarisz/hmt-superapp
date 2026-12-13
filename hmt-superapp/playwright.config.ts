import { defineConfig, devices } from '@playwright/test';
/** Jalankan `npm run build` lebih dulu. ALAMAT=https://... untuk menguji situs yang sudah tayang. */
const baseURL = process.env.ALAMAT ?? 'http://localhost:4331';
export default defineConfig({
  testDir: 'e2e', timeout: 45_000, fullyParallel: true, reporter: 'list',
  use: {
    baseURL, channel: 'chrome', locale: 'id-ID', timezoneId: 'Asia/Jakarta', permissions: ['camera'], screenshot: 'only-on-failure',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  projects: [
    { name: 'laptop', use: { viewport: { width: 1366, height: 800 } } },
    { name: 'hp', use: { ...devices['Pixel 7'], channel: 'chrome' }, grep: /@hp/ },
  ],
  webServer: process.env.ALAMAT ? undefined : { command: 'node e2e/serve.mjs', env: { PORT: '4331' }, port: 4331, reuseExistingServer: true },
});
