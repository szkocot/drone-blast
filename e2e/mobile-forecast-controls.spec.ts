import { test, expect } from '@playwright/test';

const base = process.env.DRONEBLAST_TEST_URL ?? 'https://localhost:5175/';

test.use({
  viewport: { width: 360, height: 740 },
  isMobile: true,
  hasTouch: true,
  timezoneId: 'UTC',
  serviceWorkers: 'block',
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('droneblast-settings', JSON.stringify({
      language: 'en',
      locationMode: 'custom',
      customLocation: { lat: 50.3, lon: 18.9, name: 'Test spot' },
    }));
  });
  const time = Array.from({ length: 48 }, (_, index) =>
    new Date(Date.UTC(2026, 11, 20, index)).toISOString().slice(0, 16));
  const values = Array.from({ length: 48 }, (_, i) => 10 + (i % 6));
  await page.route('**/v1/forecast**', route => route.fulfill({ json: { hourly: {
    time, wind_speed_10m: values, wind_speed_80m: values,
    wind_speed_120m: values, wind_speed_180m: values,
    wind_direction_10m: values, wind_direction_80m: values,
    temperature_2m: values, weather_code: values, wind_gusts_10m: values,
  } } }));
  await page.route('**/styles/liberty*', route => route.fulfill({
    json: { version: 8, sources: {}, layers: [] },
  }));
  await page.route('**/reverse-geocode-client**', route => route.fulfill({ json: { city: 'Test spot' } }));
});

test('touch slider and wind map end on the final available forecast hour', async ({ page }) => {
  await page.goto(base);
  const slider = page.getByRole('slider');
  await expect(slider).toBeVisible();
  const box = await slider.boundingBox();
  if (!box) throw new Error('Forecast slider did not render');
  await slider.tap({ position: { x: box.width - 1, y: box.height / 2 } });
  await expect(slider).toHaveAttribute('aria-valuenow', '47');
  await expect(slider).toHaveAttribute('aria-valuemax', '47');
  await expect(page.locator('.rows-scroll .col')).toHaveCount(1);

  await page.getByRole('button', { name: /map/i }).tap();
  const hours = page.getByLabel('Forecast hours');
  await expect(hours.getByRole('button')).toHaveCount(2);
  await expect(hours.getByRole('button', { name: /23:00/ })).toHaveClass(/active/);
});

test('a late response does not replace newer results in the mobile map search', async ({ page }) => {
  let releaseOld!: () => void;
  const oldCanFinish = new Promise<void>(resolve => { releaseOld = resolve; });
  let firstRequested!: () => void;
  const firstStarted = new Promise<void>(resolve => { firstRequested = resolve; });
  await page.route('**/search?**', async route => {
    const query = new URL(route.request().url()).searchParams.get('q');
    if (query === 'Kra') {
      firstRequested();
      await oldCanFinish;
    }
    const display = query === 'Kra' ? 'Old result' : 'New result';
    await route.fulfill({ json: [{ display_name: display, lat: '50.3', lon: '18.9' }] });
  });

  await page.goto(base);
  await page.getByRole('button', { name: /map/i }).tap();
  const search = page.getByRole('searchbox');
  await search.fill('Kra');
  await firstStarted;
  await search.fill('Katowice');
  await expect(page.getByRole('button', { name: /new result/i })).toBeVisible();
  const arrived = page.waitForResponse(resp => new URL(resp.url()).searchParams.get('q') === 'Kra');
  releaseOld();
  await (await arrived).finished();
  await page.evaluate(() => new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(page.getByRole('button', { name: /new result/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /old result/i })).toHaveCount(0);
});
