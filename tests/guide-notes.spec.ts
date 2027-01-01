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
  await page.getByRole('button', { name: 'How to get around' }).click();
  await expect(page.getByRole('dialog', { name: 'How to get around' })).toBeVisible();
}

test('info bookmark is on the main notebook pages', async ({ page }) => {
  for (const path of chromePages) {
    await page.goto(path);
    await expect(page.getByRole('button', { name: 'How to get around' }), path).toBeVisible();
    await expect(page.getByRole('group', { name: 'Paper' })).toHaveCount(0);
  }
});

test('bookmark opens notes, moves focus in, and returns it on close', async ({ page }) => {
  await page.goto('/wendigo/');
  const tab = page.getByRole('button', { name: 'How to get around' });
  await expect(tab).toHaveAttribute('aria-expanded', 'false');
  await expect(tab).toHaveAttribute('aria-controls', 'guide-notes-panel');

  await tab.click();
  const panel = page.getByRole('dialog', { name: 'How to get around' });
  await expect(panel).toBeVisible();
  await expect(tab).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#guide-notes-title')).toBeFocused();
  await expect(panel.getByText('← All entries sits at the top of the page')).toBeVisible();
  await expect(panel.getByText('Menu stamp at the top middle')).toBeVisible();
  await expect(panel.getByRole('link', { name: 'Home' })).toHaveCount(0);
  await expect(panel.getByRole('link', { name: 'About' })).toHaveCount(0);
  await expect(panel.getByRole('group', { name: 'Paper' })).toBeVisible();

  await page.getByRole('button', { name: 'Close notebook notes' }).click();
  await expect(panel).toBeHidden();
  await expect(tab).toBeFocused();
  await expect(tab).toHaveAttribute('aria-expanded', 'false');
});

test('bookmark closes with Escape and an outside click', async ({ page }) => {
  await page.goto('/entries/');
  await openNotes(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'How to get around' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'How to get around' })).toBeFocused();

  await openNotes(page);
  await page.locator('h1').click();
  await expect(page.getByRole('dialog', { name: 'How to get around' })).toBeHidden();
});

test('bookmark stays usable on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/wendigo/');
  const tab = page.getByRole('button', { name: 'How to get around' });
  await expect(tab).toBeVisible();
  await tab.click();
  const panel = page.getByRole('dialog', { name: 'How to get around' });
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).toBeTruthy();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  await expect(panel.getByRole('button', { name: 'Dark', exact: true })).toBeVisible();
});

test('bookmark unfold does not animate when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/wendigo/');
  await openNotes(page);
  const durationMs = await page.locator('[data-guide-notes-panel]').evaluate((el) => {
    const raw = getComputedStyle(el).transitionDuration.split(',')[0]?.trim() ?? '0s';
    return raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000;
  });
  expect(durationMs).toBeLessThanOrEqual(1);
});
