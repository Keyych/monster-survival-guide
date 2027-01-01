import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

// Derive the entry sets from content so this suite tracks drafts being
// promoted to published entries batch by batch, instead of hard-coding counts.
const entries = readdirSync('src/content/monsters')
  .filter((f) => f.endsWith('.mdx'))
  .map((f) => {
    const src = readFileSync(`src/content/monsters/${f}`, 'utf8');
    return {
      slug: f.replace(/\.mdx$/, ''),
      status: src.match(/^status:\s*['"]?(\w+)/m)?.[1] ?? '',
      title: (src.match(/^title:\s*['"]?([^'"\n]+?)['"]?\s*$/m)?.[1] ?? f).trim(),
    };
  });
const drafts = entries.filter((e) => e.status === 'draft');
const slugs = drafts.map((d) => d.slug);
const publishedCount = entries.filter((e) => e.status === 'published').length;
const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
// /drafts/ is only in a build made with PUBLISH_DRAFTS=1 (astro.config.mjs).
// CI sets it for both the build and this run; a deploy never does.
const draftsBuilt = process.env.PUBLISH_DRAFTS === '1';

test('drafts are not in a build that was not asked for them', async ({ request }) => {
  test.skip(draftsBuilt, 'this build was made with PUBLISH_DRAFTS=1');
  expect((await request.get('/drafts/')).status()).toBe(404);
  for (const slug of slugs) {
    expect((await request.get(`/drafts/${slug}/`)).status(), slug).toBe(404);
    expect((await request.get(`/drafts/${slug}/pocket/`)).status(), slug).toBe(404);
  }
});

for (const slug of slugs) {
  test(`${slug}: draft notebook, mobile contents, and matching A5 rules`, async ({ page }) => {
    test.skip(!draftsBuilt, 'drafts are not in this build');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/drafts/${slug}/`);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('.draft-note')).toContainText('Not published');
    await expect(page.locator('.entry-reading-time')).toContainText('draft words');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('.creature-study figcaption')).toHaveCount(0);
    await expect(page.locator('.creature-study img')).toHaveJSProperty('complete', true);
    expect(
      await page
        .locator('.creature-study img')
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    const targets = await page
      .locator('[data-contents-link]')
      .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).hash));
    expect(targets.length).toBeGreaterThan(5);
    for (const target of targets) await expect(page.locator(target)).toHaveCount(1);
    await page.locator('.entry-contents summary').click();
    await page
      .getByRole('navigation', { name: 'Entry sections', exact: true })
      .getByRole('link', { name: 'The Six Rules', exact: true })
      .click();
    await expect(page.locator('.entry-contents')).not.toHaveAttribute('open');
    await expect(page.locator('#six-rules-heading')).toBeFocused();
    await expect(page.locator('#six-rules-heading')).toBeInViewport();
    await expect(page.locator('#six-rules .rules-list > li')).toHaveCount(6);
    await expect(
      page.getByText('Draft placeholder · sources not yet checked', { exact: true }),
    ).toHaveCount(2);
    await expect(page.locator('a[href="https://example.com"]')).toHaveCount(0);
    const rules = await page
      .locator('#six-rules .rules-list li > span:last-child')
      .allTextContents();
    await page.getByRole('link', { name: 'Print pocket guide', exact: false }).click();
    await expect(page).toHaveURL(new RegExp(`/drafts/${slug}/pocket/`));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('.eyebrow')).toContainText('Unpublished draft');
    // Join title (<h2>) and body (<p>) explicitly; Astro 7 strips the
    // whitespace between them (same fix as tests/reading.spec.ts).
    const printed = await page.locator('.pocket-rules li > div').evaluateAll((divs) =>
      divs.map((d) => {
        const h2 = d.querySelector('h2')?.textContent ?? '';
        const p = d.querySelector('p')?.textContent ?? '';
        return `${h2} ${p}`;
      }),
    );
    expect(printed.map(normalize)).toEqual(rules.map(normalize));
    await expect(page.getByRole('link', { name: 'Back to the entry' })).toHaveAttribute(
      'href',
      `/drafts/${slug}/#six-rules`,
    );
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => document.fonts.ready);
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length).toBe(1);
  });
}

test('draft search is high on mobile and handles reset and no matches', async ({ page }) => {
  test.skip(!draftsBuilt, 'drafts are not in this build');
  test.skip(drafts.length === 0, 'no drafts remain');
  const searchName = drafts[0].title.replace(/^The\s+/i, '');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/drafts/');
  await expect(page.getByRole('searchbox', { name: 'Search draft entries' })).toBeInViewport();
  await expect(page.locator('[data-draft-card]')).toHaveCount(drafts.length);
  await expect(page.locator('[data-draft-card]').first()).toBeInViewport();
  await page.getByRole('searchbox').fill(searchName);
  await expect(page.locator('[data-draft-card]:visible')).toHaveCount(1);
  await expect(page.getByRole('status')).toHaveText(`1 of ${drafts.length} drafts`);
  await page.getByRole('searchbox').fill('unfindable creature');
  await expect(page.locator('[data-draft-empty]')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('[data-draft-card]:visible')).toHaveCount(drafts.length);
  await expect(page.getByRole('searchbox')).toBeFocused();
});

test('drafts stay outside public indexes, feed, sitemap, and pocket routes', async ({
  request,
  page,
}) => {
  for (const path of ['/entries/', '/rss.xml', '/sitemap-0.xml']) {
    const response = await request.get(path);
    expect(response.ok(), path).toBeTruthy();
    expect(await response.text(), path).not.toContain('/drafts/');
  }
  await page.goto('/entries/');
  await expect(page.locator('[data-card]')).toHaveCount(publishedCount);
  for (const slug of slugs) {
    const response = await request.get(`/pocket/${slug}/`);
    expect(response.status(), slug).toBe(404);
  }
});
