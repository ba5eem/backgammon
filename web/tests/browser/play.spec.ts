import { expect, test, type Page } from '@playwright/test';

async function instant(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('matchroom.web.preferences.v1', JSON.stringify({
      theme: 'classic', pace: 'instant', legalMoves: true, autoRoll: false,
    }));
  });
}

async function practice(page: Page, physical = false) {
  await page.goto('/play?opponent=flint-v1');
  await page.getByTestId('mode-practice').click();
  await page.getByLabel('Match length').selectOption('1');
  if (physical) await page.getByRole('checkbox', { name: 'Enter physical dice rolls' }).check();
}

async function nextTurnAction(page: Page) {
  const selectors = {
    result: '[data-testid=match-result]',
    confirm: '[data-testid=confirm]',
    roll: '[data-testid=roll]',
    take: '[data-testid=take]',
    move: '[data-legal-destination=true]',
    select: '[data-legal-source=true]',
  };
  let next: keyof typeof selectors | undefined;
  await expect.poll(async () => {
    next = await page.evaluate(values => {
      for (const key of Object.keys(values) as (keyof typeof values)[]) {
        if (document.querySelector('[aria-busy=true]')) break;
        const element = document.querySelector<HTMLElement>(values[key]);
        if (!element?.getClientRects().length || element.matches(':disabled')) continue;
        if (key !== 'result') element.click();
        return key;
      }
      return undefined;
    }, selectors);
    return next;
  }).toBeTruthy();
  return next === 'result';
}

test('a live browser match restores from IndexedDB and finishes under the shared rules', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The complete match runs on desktop.');
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await instant(page);
  await practice(page);
  await page.getByTestId('start-match').click();
  await expect(page.getByTestId('roll')).toBeVisible();
  await page.getByTestId('roll').click();
  await expect(page.getByRole('region', { name: 'Match controls' })).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.getByTestId('match-result')).not.toBeVisible();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Match controls' })).toBeVisible();
  for (let action = 0; action < 500; action++) {
    if (await nextTurnAction(page)) break;
  }
  await expect(page.getByTestId('match-result')).toContainText(/won the match/);
  await page.screenshot({ path: testInfo.outputPath('match-result.png'), animations: 'disabled' });
  await page.getByTestId('start-match').click();
  await page.getByRole('link', { name: 'Insights' }).click();
  const insights = page.getByRole('region', { name: 'Insights' });
  await insights.getByRole('button', { name: 'Practice' }).click();
  await expect(insights.getByText('1 completed match awaits analysis.')).toBeVisible();
  const history = page.getByRole('region', { name: 'Practice history' });
  await history.getByRole('button', { name: 'Review match against Flint' }).click();
  await history.getByRole('button', { name: 'Review my decisions' }).click();
  await expect(history.getByRole('heading', { name: 'Review', exact: true })).toBeVisible();
  await expect(insights.getByText(/1 of 1 eligible matches reviewed/)).toBeVisible();
  await expect(insights.getByText('Checker loss per move')).toBeVisible();
  expect(errors).toEqual([]);
});

test('setup and active controls fit the viewport', async ({ page }, testInfo) => {
  await practice(page);
  await page.getByTestId('start-match').click();
  await expect(page.getByTestId('roll')).toBeVisible();
  const fits = async () => {
    const viewport = page.viewportSize()!;
    const control = await page.getByTestId('roll').boundingBox();
    expect(control?.y).toBeGreaterThanOrEqual(0);
    expect((control?.y ?? viewport.height) + (control?.height ?? 1)).toBeLessThanOrEqual(viewport.height + 1);
    const layout = await page.getByTestId('backgammon-board').evaluate(board => {
      const points = [...board.querySelectorAll('[data-row]')];
      return {
        pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
        stacksFit: points.every(point => {
          const row = point.getBoundingClientRect();
          return [...point.querySelectorAll('[data-checker]')].every(checker => {
            const box = checker.getBoundingClientRect();
            return box.top >= row.top - 1 && box.bottom <= row.bottom + 1;
          });
        }),
      };
    });
    expect(layout).toEqual({ pageFits: true, stacksFit: true });
  };
  await fits();
  await page.screenshot({ path: testInfo.outputPath('active.png'), animations: 'disabled' });
  if (testInfo.project.name === 'mobile') {
    await page.setViewportSize({ width: 844, height: 390 });
    await fits();
    await page.screenshot({ path: testInfo.outputPath('landscape.png'), animations: 'disabled' });
  }
});

test('the installed service worker resumes a match and runs an AI move offline', async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One offline integration check per release.');
  await instant(page);
  await practice(page, true);
  await page.getByTestId('start-match').click();
  await expect(page.getByRole('button', { name: 'Use roll' })).toBeVisible();
  await page.getByText('Offline & installation', { exact: true }).click();
  await page.getByRole('button', { name: /Download for offline play/ }).click();
  await expect(page.getByText('Ready to play offline.')).toBeVisible({ timeout: 60000 });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Use roll' })).toBeVisible();
  await page.getByLabel('First die').selectOption('1');
  await page.getByLabel('Second die').selectOption('5');
  await page.getByRole('button', { name: 'Use roll' }).click();
  await expect(page.getByRole('region', { name: 'Match controls' })).toContainText('Your turn');
  await expect(page.getByRole('region', { name: 'Match controls' })).not.toContainText('fallback move');
});

test('a local backup restores a Career slot after a confirmed reset', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One backup round trip per release.');
  await page.goto('/play?mode=career&opponent=alder-vale');
  await page.getByTestId('start-match').click();
  await expect(page.getByTestId('roll')).toBeVisible();
  await page.getByText('Local saves', { exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download backup' }).click();
  const backup = await downloaded;
  const file = testInfo.outputPath('career-backup.json');
  await backup.saveAs(file);
  await page.getByRole('button', { name: 'Reset Career', exact: true }).click();
  await expect(page.getByTestId('roll')).toBeVisible();
  await page.getByRole('button', { name: 'Confirm Career reset' }).click();
  await expect(page.getByText('Career reset.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('start-match')).toBeVisible();
  await page.getByLabel('Choose a backup file').setInputFiles(file);
  await page.getByRole('button', { name: 'Replace local progress' }).click();
  await expect(page.getByText('Backup restored.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('roll')).toBeVisible();
});

test('a checker can be moved with a desktop drag and undone', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Native HTML drag is tested with a mouse.');
  await practice(page, true);
  await page.getByTestId('start-match').click();
  await page.getByLabel('First die').selectOption('6');
  await page.getByLabel('Second die').selectOption('1');
  await page.getByRole('button', { name: 'Use roll' }).click();
  const source = page.getByTestId('point-8');
  const target = page.getByTestId('point-7');
  await expect(source).toHaveAttribute('draggable', 'true');
  await source.dragTo(target);
  await expect(target).toHaveAccessibleName(/1 your checker/);
  await page.getByTestId('undo').click();
  await expect(target).toHaveAccessibleName(/empty/);
});


test('natural AI playback shows dice and moves checkers in sequence without shifting the board', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One timed playback check per browser.');
  await practice(page, true);
  await page.getByTestId('start-match').click();
  await page.getByLabel('First die').selectOption('1');
  await page.getByLabel('Second die').selectOption('5');
  const board = page.getByTestId('backgammon-board');
  const before = await board.boundingBox();
  const flights = board.evaluate(element => new Promise<{
    key: string; x: number; y: number; width: number; height: number; dice: number;
  }[]>(resolve => {
    const seen: { key: string; x: number; y: number; width: number; height: number; dice: number }[] = [];
    const observer = new MutationObserver(() => {
      const key = element.querySelector('[data-checker-flight]')?.getAttribute('data-checker-flight');
      if (!key || seen.some(sample => sample.key === key)) return;
      const { x, y, width, height } = element.getBoundingClientRect();
      const dice = document.querySelectorAll('[role=img][aria-label^="Die "]').length;
      seen.push({ key, x, y, width, height, dice });
      if (seen.length === 2) {
        observer.disconnect();
        resolve(seen);
      }
    });
    observer.observe(element, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); resolve(seen); }, 9000);
  }));
  await page.getByRole('button', { name: 'Use roll' }).click();
  const samples = await flights;
  expect(samples.map(sample => sample.key.split(':').at(-1))).toEqual(['0', '1']);
  for (const { x, y, width, height, dice } of samples) {
    expect(dice).toBe(2);
    expect({ x, y, width, height }).toEqual(before);
  }
  await expect(page.getByRole('region', { name: 'Match controls' })).toContainText('Your turn');
  expect(await board.boundingBox()).toEqual(before);
});
