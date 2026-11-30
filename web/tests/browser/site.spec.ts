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
  for (const path of ['/', '/technology', '/engineering', '/opponents', '/accessibility', '/privacy', '/support']) {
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
  for (const path of ['/', '/technology', '/engineering', '/opponents', '/accessibility', '/privacy', '/support', '/play']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map(item => [item.id, item.nodes.map(node => node.target)]), path).toEqual([]);
  }
});

test('public support and privacy are reachable from the site and game', async ({ page }) => {
  await page.goto('/');
  const resources = page.getByRole('navigation', { name: 'Matchroom resources' });
  const support = resources.getByRole('link', { name: 'Support', exact: true });
  await expect(support).toBeVisible();
  await support.click();
  await expect(page.getByRole('heading', { name: 'Matchroom support' })).toBeVisible();
  await page.getByRole('link', { name: 'Contact the developer' }).click();
  await expect(page).toHaveURL(/\/support#contact$/);
  await expect(page.getByRole('link', { name: 'Open GitHub Issues' })).toHaveAttribute(
    'href', 'https://github.com/ba5eem/backgammon/issues',
  );
  await page.getByRole('main').getByRole('link', { name: 'Privacy policy' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Native iPhone app' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Playable web app and PWA' })).toBeVisible();
  await page.goto('/play');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const settings = page.getByRole('region', { name: 'Play settings' });
  await settings.getByText('About and support', { exact: true }).click();
  await expect(settings.getByRole('link', { name: 'Support', exact: true })).toHaveAttribute('href', '/support');
  await expect(settings.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy');
  await expect(settings.getByRole('link', { name: 'Website dependency notices' })).toHaveAttribute('href', '/third-party-notices.txt');
  await expect(settings.getByRole('link', { name: 'Open Sage and browser runtime notices' })).toHaveAttribute('href', '/engine/NOTICE.txt');
});

test('the website and offline game credit the dataset creator and license', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One attribution journey per browser.');
  const dataset = 'https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon';
  const license = 'https://creativecommons.org/licenses/by/4.0/';
  for (const [path, heading] of [['/', 'How I built the opponents'], ['/technology', 'The Arkadium dataset']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.getByRole('main').locator(`a[href="${dataset}"]`).first()).toBeVisible();
    await expect(page.getByRole('main').locator(`a[href="${license}"]`).first()).toBeVisible();
    await expect(page.getByRole('main').getByText(/Arkadium Inc\./).first()).toBeVisible();
  }
  await page.goto('/play');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByText('Offline & installation', { exact: true }).click();
  await page.getByRole('button', { name: /Download for offline play/ }).click();
  await expect(page.getByText('Ready to play offline.')).toBeVisible({ timeout: 60_000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.context().setOffline(true);
  await page.reload();
  const settings = page.getByRole('region', { name: 'Play settings' });
  await settings.getByText('About and support', { exact: true }).click();
  await expect(settings.getByRole('link', { name: 'Arkadium Backgammon Dataset' })).toHaveAttribute('href', dataset);
  await expect(settings.getByRole('link', { name: 'CC BY 4.0' })).toHaveAttribute('href', license);
  await expect(settings.getByText(/Arkadium Inc\./).first()).toBeVisible();
  const notices = await page.evaluate(async () => {
    const response = await fetch('/third-party-notices.txt');
    return { status: response.status, body: await response.text() };
  });
  expect(notices.status).toBe(200);
  expect(notices.body).toContain('Arkadium Inc.');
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
  const trigger = opponent.getByRole('button', { name: 'Scouting profile for Alder Vale' });
  await trigger.click();
  const report = page.getByRole('dialog', { name: 'Alder Vale' });
  await expect(report.locator('blockquote')).toBeVisible();
  await expect(report.getByRole('heading', { name: 'Close the harbor' })).toBeVisible();
  await expect(report.getByText(/Bring your farthest checkers out/)).toBeVisible();
  await report.getByRole('button', { name: 'Close scouting profile' }).click();
  await expect(trigger).toBeFocused();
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
  const hero = page.getByRole('region', { name: 'Backgammon', exact: true });
  await expect(hero.getByRole('img', { name: /opening 3–1/i })).toBeVisible();
  await expect(hero.getByRole('link', { name: 'Play in browser' })).toHaveAttribute('href', '/play');
  await expect(hero.getByRole('link', { name: 'Download on the App Store' })).toHaveCount(0);
  await hero.getByRole('link', { name: 'Try the Engine Lab' }).click();
  await expect(page).toHaveURL(/#engine-lab$/);
  const fairPlay = page.getByRole('region', { name: 'Fair play and privacy' });
  await expect(fairPlay.getByText(/Completely free/)).toBeVisible();
  await expect(fairPlay.getByText(/No ads, in-app purchases, subscriptions, accounts, or tracking/)).toBeVisible();
  await expect(fairPlay.getByText(/same random dice source/)).toBeVisible();
  await expect(fairPlay.getByRole('heading', { name: 'Replay your matches' })).toBeVisible();
  await expect(fairPlay.getByText(/export or reset/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Hugging Face', exact: true }).first()).toBeVisible();
  const iphone = page.getByRole('region', { name: 'Matchroom for iPhone' });
  await expect(iphone).toBeVisible();
  const listing = iphone.getByRole('link', { name: 'Download on the App Store' });
  for (const link of await listing.all()) {
    await expect(link).toHaveAttribute('href', /^https:\/\/apps\.apple\.com\//);
  }
  await expect(page.getByText(/coming soon/i)).toHaveCount(0);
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

test('the build story credits the collaboration and links to Baseem’s profiles', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One collaboration check per browser.');
  await page.goto('/');
  const credits = page.getByRole('region', { name: 'Built with Codex and Superpowers' });
  await expect(credits.getByRole('link', { name: 'OpenAI Codex' })).toHaveAttribute('href', 'https://openai.com/codex/');
  await expect(credits.getByRole('link', { name: 'Superpowers' })).toHaveAttribute('href', 'https://github.com/obra/superpowers');
  await expect(credits.getByText(/Next.js, React, Tailwind CSS/)).toBeVisible();
  await expect(credits.getByText(/React Native, Objective-C\+\+ and SQLite/)).toBeVisible();
  const profiles = page.getByRole('navigation', { name: 'Find Baseem online' });
  await expect(profiles.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/ba5eem');
  await expect(profiles.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/bmissaghi/');
  await expect(profiles.getByRole('link', { name: 'Cyclebyte' })).toHaveAttribute('href', 'https://cyclebyte.dev');
  await expect(profiles.getByRole('link', { name: 'Portfolio and résumé', exact: true })).toHaveAttribute('href', 'https://baseem.dev');
  await credits.getByRole('link', { name: 'Read the build retrospective' }).click();
  await expect(page.getByRole('heading', { name: 'How I worked with Codex' })).toBeVisible();
  await expect(page.getByText('72', { exact: true })).toBeVisible();
  await expect(page.getByText('6h 57m', { exact: true })).toBeVisible();
});

test('the opening preview moves one checker and respects reduced motion', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One motion preference check per browser.');
  await page.goto('/');
  const board = page.getByRole('region', { name: 'Backgammon', exact: true })
    .getByRole('img', { name: /opening 3–1/i });
  await expect(board).toBeVisible();
  await board.scrollIntoViewIfNeeded();
  const checker = board.locator('[data-location="5"] [data-checker="player"]:last-child');
  await expect(checker).toHaveCSS('animation-name', 'mk-make-five');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(checker).toHaveCSS('animation-name', 'none');
});


test('the donation page displays and copies the Bitcoin receiving address', async ({ page, browserName }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One donation check per browser.');
  const address = 'bc1qaaswjgntre0aersxzmcdfqnspmzhgufwa3f4aa';
  if (browserName === 'chromium') {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  }
  await page.goto('/');
  await page.getByRole('link', { name: 'Support development' }).click();
  await expect(page).toHaveURL(/\/donate$/);
  await expect(page.getByRole('heading', { name: 'Support development' })).toBeVisible();
  await expect(page.getByText(address, { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Bitcoin receiving address QR code' })).toBeVisible();
  if (browserName === 'chromium') {
    await page.getByRole('button', { name: 'Copy Bitcoin address' }).click();
    await expect(page.getByRole('status')).toHaveText('Address copied.');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);
  }
});

test('the homepage introduces Baseem and offers separate links for hiring and project work', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One developer profile check per browser.');
  await page.goto('/');
  await page.getByRole('link', { name: 'About the developer' }).click();
  const about = page.getByRole('region', { name: 'About the developer' });
  await expect(about.getByText(/open to software engineering roles/)).toBeVisible();
  await expect(about.getByRole('link', { name: 'Connect with Baseem on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/bmissaghi/');
  await expect(about.getByRole('link', { name: 'Discuss a project with Cyclebyte' })).toHaveAttribute('href', 'https://cyclebyte.dev');
});


test('opens scouting without changing card geometry or showing the retired scouting copy', async ({ page }) => {
  await page.goto('/opponents');
  await expect(page.getByText(/leaves fewer blots in contact/)).toHaveCount(0);
  const cards = page.locator('.mk-directory-card');
  const geometry = () => cards.evaluateAll(elements => elements.map(el => ({
    top: el.getBoundingClientRect().top + window.scrollY,
    left: el.getBoundingClientRect().left + window.scrollX,
    height: el.getBoundingClientRect().height,
  })));
  const trigger = page.getByRole('button', { name: 'Scouting profile for Clove Tarn' });
  await trigger.scrollIntoViewIfNeeded();
  const before = await geometry();
  await trigger.click();
  const report = page.getByRole('dialog', { name: 'Clove Tarn' });
  await expect(report).toBeVisible();
  expect(await geometry()).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(report).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await geometry()).toEqual(before);
});
