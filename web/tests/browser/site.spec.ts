import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test('marketing routes are readable and link to the product', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const downloads: string[] = [];
  page.on('request', request => downloads.push(new URL(request.url()).pathname));
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('a[href="/play"]').first()).toBeVisible();
  expect(downloads.some(path => path.startsWith('/engine/'))).toBe(false);
  for (const path of ['/', '/technology', '/engineering', '/opponents', '/accessibility']) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(fits, path).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`${path.slice(1) || 'home'}.png`), fullPage: true, animations: 'disabled' });
  }
  expect(errors).toEqual([]);
});

test('public pages and game setup pass automated WCAG A and AA checks', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One accessibility scan per browser.');
  for (const path of ['/', '/technology', '/engineering', '/opponents', '/accessibility', '/play']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map(item => [item.id, item.nodes.map(node => node.target)]), path).toEqual([]);
  }
});

test('manifest and security headers describe a standalone app', async ({ request }) => {
  const manifestResponse = await request.get('/manifest.webmanifest');
  expect(manifestResponse.status()).toBe(200);
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/play' });
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.status()).toBe(200);
  }
  const health = await request.get('/api/health');
  expect(await health.json()).toEqual({ status: 'ok' });
  expect(health.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
});

test('finds a fictional opponent and opens the right match setup', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One directory-to-play journey per browser.');
  await page.goto('/opponents');
  await page.getByRole('button', { name: 'First Steps' }).click();
  await page.getByLabel('Find an opponent').fill('Alder Vale');
  await expect(page.getByText('1 opponent found')).toBeVisible();
  const opponent = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Alder Vale' }) });
  await opponent.getByText('Scouting profile', { exact: true }).click();
  await expect(opponent.locator('blockquote')).toBeVisible();
  await opponent.getByRole('link', { name: 'Challenge Alder Vale' }).click();
  await expect(page).toHaveURL(/\/play\?opponent=alder-vale-v1$/);
  await expect(page.getByTestId('opponent-select')).toHaveValue('alder-vale-v1');
});

test('homepage exposes the human data, iPhone availability and a working lab', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One homepage lab journey per browser.');
  const engineAssets: string[] = [];
  page.on('request', request => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.endsWith('/open-sage.data')) engineAssets.push(pathname);
  });
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Backgammon with AI that plays like people' });
  await expect(hero.getByRole('link', { name: 'Hugging Face' })).toBeVisible();
  await hero.getByRole('link', { name: 'Download on the App Store' }).click();
  await expect(page.getByText('App Store listing coming soon.')).toBeVisible();
  await expect(page.getByRole('group', { name: 'How well do the profiles predict human moves?' })).toBeVisible();
  expect(engineAssets).toEqual([]);
  await page.getByRole('button', { name: 'Open the interactive lab' }).click();
  const lab = page.getByRole('region', { name: 'Engine lab', exact: true });
  await lab.getByRole('button', { name: 'Run benchmark' }).click();
  await expect(lab.getByRole('table')).toContainText('8/5 6/5');
  await expect(lab.getByRole('heading', { name: 'Time per run' })).toBeVisible();
});

test('skip links move keyboard focus to content', async ({ page, browserName }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One keyboard check per browser.');
  for (const [path, target, label] of [
    ['/', '#main-content', 'Skip to content'],
    ['/play', '#game-setup', 'Skip to game'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: label })).toBeAttached();
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    await expect(page.getByRole('link', { name: label })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator(target)).toBeFocused();
  }
});
