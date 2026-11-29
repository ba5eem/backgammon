import { expect, test } from '@playwright/test';

test('a cold browser worker runs checker and cube benchmarks offline', async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One cold offline engine check per release.');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/play');
  await page.getByText('Offline & installation', { exact: true }).click();
  await page.getByRole('button', { name: /Download for offline play/ }).click();
  await expect(page.getByText('Ready to play offline.')).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.goto('/technology');
  const lab = page.getByRole('region', { name: 'Engine lab' });
  await expect(lab).toBeVisible();
  await context.setOffline(true);
  await lab.getByRole('button', { name: 'Run benchmark' }).click();
  await expect(lab.getByText('Candidate moves from', { exact: false })).toBeVisible();
  await expect(lab.getByRole('table')).toContainText('8/5 6/5');
  await expect(lab.getByText('Analysis p95')).toBeVisible();
  await lab.getByLabel('Move policy').selectOption({ index: 1 });
  await expect(lab.getByRole('table').getByText('Selected', { exact: true })).toHaveCount(1);
  await expect(lab.getByText('uses the same fixed sample draw', { exact: false })).toBeVisible();

  await lab.getByLabel('Position').selectOption({ label: 'Race cube' });
  await lab.getByRole('button', { name: 'Run benchmark' }).click();
  await expect(lab.getByText('Cube recommendation', { exact: false })).toBeVisible();
  expect(errors).toEqual([]);
});
