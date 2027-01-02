// @ts-check
import { rm } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

import { site } from './src/config/site.ts';

/**
 * Drafts are unpublished entries, so they do not go out with the site.
 *
 * /drafts/* used to be built into every deploy and kept out of sight only by a
 * noindex and a robots.txt line — which hides a page from search, not from
 * anyone who has or guesses the address. The tree is now removed from the build
 * output unless PUBLISH_DRAFTS=1 is set. `npm run dev` is not a build and still
 * shows every draft; CI sets the variable so the draft tests keep running
 * against a real build. Cloudflare Pages does not set it, so neither the live
 * site nor a preview deploy carries them.
 *
 * @returns {import('astro').AstroIntegration}
 */
function withholdDrafts() {
  return {
    name: 'withhold-drafts',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        if (process.env.PUBLISH_DRAFTS === '1') {
          logger.warn('PUBLISH_DRAFTS=1 — /drafts/ is in this build. Do not deploy it.');
          return;
        }
        await rm(new URL('drafts/', dir), { recursive: true, force: true });
        logger.info('/drafts/ left out of the build.');
      },
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: site.url,
  integrations: [
    mdx(),
    sitemap({
      // /drafts/* is the internal editorial preview tree — not for public
      // crawl. It is also removed from production builds altogether (see
      // withholdDrafts above); this filter covers a build that keeps it.
      filter: (page) =>
        !page.includes('/drafts/') && !page.includes('/states/') && !page.includes('/offline/'),
    }),
    withholdDrafts(),
  ],
});
