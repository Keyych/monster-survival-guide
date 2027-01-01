import { test, expect } from '@playwright/test';
import { XMLParser } from 'fast-xml-parser';

const STATE_KINDS = [
  'empty',
  'loading',
  'error',
  'success',
  'disabled',
  'offline',
  'skeleton',
] as const;

test('states preview lists all seven specimens and stays out of the sitemap', async ({
  page,
  request,
}) => {
  const response = await page.goto('/states/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('h1')).toContainText('Interface');

  for (const kind of STATE_KINDS) {
    await expect(page.locator(`[data-states-grid] [data-ui-state="${kind}"]`)).toBeVisible();
  }

  await expect(page.getByRole('button', { name: 'Post comment' })).toBeDisabled();

  const sitemap = await request.get('/sitemap-index.xml');
  const parser = new XMLParser({ ignoreAttributes: false });
  const index = parser.parse(await sitemap.text());
  const children = index.sitemapindex?.sitemap;
  const entries = Array.isArray(children) ? children : [children];
  const locs: string[] = [];
  for (const entry of entries) {
    const childPath = new URL(entry.loc).pathname;
    const child = await request.get(childPath);
    const parsed = parser.parse(await child.text());
    const urls = parsed.urlset?.url;
    for (const url of Array.isArray(urls) ? urls : [urls]) {
      locs.push(new URL(url.loc).pathname);
    }
  }
  expect(locs.some((path) => path.includes('/states'))).toBeFalsy();
  expect(locs.some((path) => path.includes('/offline'))).toBeFalsy();

  const rss = await request.get('/rss.xml');
  expect(await rss.text()).not.toContain('/states/');
});

test('states preview has no empty ad gap above the stamps in light or dark paper', async ({
  page,
}) => {
  await page.goto('/states/');
  await page.getByRole('button', { name: 'How to use this notebook' }).click();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ad-banner--top')).toBeHidden({ timeout: 8000 });
  const lightGap = await page.evaluate(() => {
    const bar = document.querySelector('.classification-bar');
    const stamps = document.querySelector('.stamp-row');
    if (!bar || !stamps) return null;
    return Math.round(stamps.getBoundingClientRect().top - bar.getBoundingClientRect().bottom);
  });
  expect(lightGap).toBeLessThan(140);

  await page.getByRole('button', { name: 'How to use this notebook' }).click();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.ad-banner--top')).toBeHidden({ timeout: 8000 });
  const darkGap = await page.evaluate(() => {
    const bar = document.querySelector('.classification-bar');
    const stamps = document.querySelector('.stamp-row');
    if (!bar || !stamps) return null;
    return Math.round(stamps.getBoundingClientRect().top - bar.getBoundingClientRect().bottom);
  });
  expect(darkGap).toBeLessThan(140);
});

test('states preview uses the site-wide paper switch', async ({ page }) => {
  await page.goto('/states/');
  await expect(page.getByRole('button', { name: 'How to use this notebook' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Light paper' })).toHaveCount(0);
  await page.getByRole('button', { name: 'How to use this notebook' }).click();
  await expect(page.getByRole('group', { name: 'Paper' })).toBeVisible();
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('index search shows the empty state when nothing matches', async ({ page }) => {
  await page.goto('/entries/');
  await page.getByRole('searchbox', { name: 'Search entries' }).fill('zzzz-no-such-cryptid');
  await expect(page.locator('[data-filter-empty]')).toBeVisible();
  await expect(page.locator('[data-filter-empty] [data-ui-state="empty"]')).toBeVisible();
  await expect(page.locator('[data-card]:visible')).toHaveCount(0);
});

test('comments show skeleton then empty, and keep submit disabled until the form is valid', async ({
  page,
}) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/api/posts/wendigo/comments', async (route) => {
    if (route.request().method() === 'GET') {
      await gate;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ comments: [] }),
      });
      return;
    }
    await route.fallback();
  });

  await page.goto('/wendigo/');
  await expect(page.locator('[data-comments-loading] [data-ui-state="loading"]')).toBeVisible();
  await expect(page.locator('[data-comments-skeleton]')).toBeVisible();
  await expect(page.locator('[data-comments-section]')).toHaveAttribute('aria-busy', 'true');
  release();
  await expect(page.locator('[data-comments-empty] [data-ui-state="empty"]')).toBeVisible();
  await expect(page.locator('[data-comments-submit]')).toBeDisabled();

  await page.locator('.comments-form input[name="author"]').fill('Field notes');
  await page.locator('.comments-form textarea[name="body"]').fill('A correction for the ledger.');
  await expect(page.locator('[data-comments-submit]')).toBeEnabled();
});

test('comments show the error state when the ledger fails', async ({ page }) => {
  await page.route('**/api/posts/wendigo/comments', async (route) => {
    await route.fulfill({ status: 503, body: 'unavailable' });
  });
  await page.goto('/wendigo/');
  await expect(page.locator('[data-comments-error] [data-ui-state="error"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry ledger' })).toBeVisible();
});

test('comments show success after a filed note', async ({ page }) => {
  await page.route('**/api/posts/wendigo/comments', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ comments: [] }),
      });
      return;
    }
    await route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        pending: false,
        comment: {
          id: 42,
          author: 'Field notes',
          body: 'A correction for the ledger.',
          created_at: '2026-12-01 12:00:00',
        },
      }),
    });
  });

  await page.goto('/wendigo/');
  await expect(page.locator('[data-comments-empty]')).toBeVisible();
  await page.locator('.comments-form input[name="author"]').fill('Field notes');
  await page.locator('.comments-form textarea[name="body"]').fill('A correction for the ledger.');
  await page.locator('[data-comments-submit]').click();
  await expect(page.locator('[data-comments-success] [data-ui-state="success"]')).toBeVisible();
  await expect(page.locator('.comment-author')).toHaveText('Field notes');
});

test('offline banner appears when the browser goes offline', async ({ page, context }) => {
  await page.goto('/entries/');
  await expect(page.locator('[data-offline-banner]')).toBeHidden();
  await context.setOffline(true);
  await expect(page.locator('[data-offline-banner]')).toBeVisible();
  await expect(page.locator('[data-offline-banner] [data-ui-state="offline"]')).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator('[data-offline-banner]')).toBeHidden();
});

test('offline fallback page is available and noindexed', async ({ page }) => {
  const response = await page.goto('/offline/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  await expect(page.locator('main [data-ui-state="offline"]')).toBeVisible();
});

test('loading spinner respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/states/');
  const animation = await page
    .locator('.ui-state__spinner')
    .first()
    .evaluate((el) => {
      return getComputedStyle(el).animationName;
    });
  expect(animation === 'none' || animation === '').toBeTruthy();
});
