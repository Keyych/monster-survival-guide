import { test, expect, type Page } from '@playwright/test';

const chromePages = [
  '/wendigo/',
  '/entries/',
  '/offline/',
  '/states/',
  '/pocket/slenderman/',
  ...(process.env.PUBLISH_DRAFTS === '1' ? ['/drafts/', '/drafts/banshee/'] : []),
];

async function openNotes(page: Page) {
  await page.getByRole('button', { name: 'How to use this notebook' }).click();
  await expect(page.getByRole('dialog', { name: 'How to use this notebook' })).toBeVisible();
}

test('paper switch lives inside the notebook bookmark', async ({ page }) => {
  for (const path of chromePages) {
    await page.goto(path);
    await expect(page.getByRole('group', { name: 'Paper' })).toHaveCount(0);
    await openNotes(page);
    await expect(page.getByRole('group', { name: 'Paper' }), path).toBeVisible();
  }
});

test('paper switch changes theme and remembers the choice', async ({ page }) => {
  await page.goto('/wendigo/');
  await openNotes(page);
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('msg-theme'))).toBe('dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await openNotes(page);
  await expect(page.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.goto('/entries/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('device preference follows prefers-color-scheme until a choice is stored', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/entries/');
  await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await openNotes(page);
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  await page.getByRole('button', { name: 'Device', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme-pref', 'system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('saved dark theme is applied before first paint', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('msg-theme', 'dark');
  });
  await page.goto('/wendigo/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const paper = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),
  );
  expect(paper.toLowerCase()).toBe('#1a1610');
});

test('theme switch does not animate when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/states/');
  await openNotes(page);
  const durationMs = await page
    .locator('.theme-toggle__group button')
    .first()
    .evaluate((el) => {
      const raw = getComputedStyle(el).transitionDuration.split(',')[0]?.trim() ?? '0s';
      return raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000;
    });
  expect(durationMs).toBeLessThanOrEqual(1);
});
