# Monster Survival Guide

Claude Code reads this file automatically. The project notes live in
[`AGENTS.md`](AGENTS.md). Read that file in full before changing the site.
If this file and `AGENTS.md` disagree, follow `AGENTS.md`.

UI states, the `/states/` preview, offline handling, ad-slot collapse, the
notebook bookmark, and the Paper switch are documented in
[`docs/ui-states.md`](docs/ui-states.md). Edit the bookmark notes in
`src/config/guide-notes.ts`. Read those files before changing those parts of
the notebook.

## Do not skip

- Open a pull request against `main`. Do not merge, and do not push to
  `main`. Merging deploys the live site. The owner reviews PRs and preview
  deploys first.
- Keep `site.url` in `src/config/site.ts` (and Astro `site` in
  `astro.config.mjs`) as `https://monster-survival-guide.com`. Canonical
  URLs, OG images, the sitemap, and RSS depend on it.
- When publishing an entry, add its slug to `ALLOWED_SLUGS` in
  `functions/api/posts/[slug]/comments.ts`.
- Do not set `PUBLISH_DRAFTS=1` on Cloudflare. Drafts stay off the live
  site and preview deploys unless that variable is set at build time.
- Social links and contact emails live in `src/config/site.ts`.
- Comments moderation is `functions/admin/comments.ts` with D1.
- The e2e CI job is pinned to `ubuntu-24.04` because of Playwright/Chromium.
- New or replacement monster drawings must follow the illustration rules
  in `AGENTS.md`.
- Keep one Paper switch, inside the notebook bookmark. Do not add a second
  theme control.
