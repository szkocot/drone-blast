import { test, expect } from '@playwright/test';

const base = process.env.DRONEBLAST_TEST_URL ?? 'https://localhost:5175/';

test.use({ serviceWorkers: 'block' });

test('first launch can choose a spot without geolocation', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
  });
  await page.route('**/styles/liberty*', route => route.fulfill({
    json: { version: 8, sources: {}, layers: [] },
  }));
  await page.route('**/reverse-geocode-client**', route => route.fulfill({ json: { city: 'Chorzów' } }));
  await page.goto(base);
  await expect(page.getByRole('button', { name: /use this spot/i })).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('retry asks the API again at the same GPS position after an outage', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 50.3, longitude: 18.9 });
  let calls = 0;
  let available = false;
  await page.route('**/v1/forecast**', route => {
    calls++;
    if (!available) return route.fulfill({ status: 503 });
    const time = Array.from({ length: 24 }, (_, i) =>
      new Date(Date.UTC(2026, 11, 20, i)).toISOString().slice(0, 16));
    const numbers = Array(24).fill(10);
    return route.fulfill({ json: { hourly: {
      time, wind_speed_10m: numbers, wind_speed_80m: numbers,
      wind_speed_120m: numbers, wind_speed_180m: numbers,
      wind_direction_10m: numbers, wind_direction_80m: numbers,
      temperature_2m: numbers, weather_code: numbers, wind_gusts_10m: numbers,
    } } });
  });
  await page.route('**/reverse-geocode-client**', route => route.fulfill({ json: { city: 'Chorzów' } }));
  await page.goto(base);
  const retry = page.getByRole('button', { name: /retry/i });
  await expect(retry).toBeVisible({ timeout: 15_000 });
  const firstCalls = calls;
  available = true;
  await retry.click();
  await expect.poll(() => calls).toBeGreaterThan(firstCalls);
  await expect(page.getByRole('button', { name: /map/i })).toBeVisible({ timeout: 15_000 });
});
