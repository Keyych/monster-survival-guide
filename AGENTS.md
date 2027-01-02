# Monster Survival Guide — agent notes

Source of truth for coding agents (Claude Code, ChatGPT/Codex, Cursor, and
others). `CLAUDE.md` points here. If the two files disagree, follow this file
and update `CLAUDE.md` so it still points here.

`README.md` is the long human changelog. Prefer this file and the code when
they disagree. Parts of the README are stale (Astro 6 vs the current Astro 7
lockfile, `pages.dev` as the production URL, “eight published entries”,
“twenty drafts”, and an MIT code licence that `LICENSE` does not grant).

Other PRs may add a subsection under **Open work** or **Notes from other PRs**.
Keep those headings so later notes have a place to land.

## How to use these notes

- Read this file before changing the site.
- Verify claims against the code. Counts of published entries and drafts
  change as entries ship.
- Open a pull request against `main`. Do not merge, and do not push to
  `main`. Merging deploys the live site. The owner reviews PRs and preview
  deploys before anything lands.

## Project

Field-manual / notebook site cataloguing cryptids and folklore entities:
origins, behaviour, documented encounters, and six survival rules per entry.
Byline: Zazu. Signature on the site: Stallbaumers.

- Live site: https://monster-survival-guide.com
- Hosting: Cloudflare Pages, automated deploys from `main`
- Comments: Cloudflare Pages Functions + D1 (`COMMENTS_DB`)
- Repo on GitHub: `Keyych/monster-survival-guide` (the About page still
  links `shezazoed-creator/monster-survival-guide`)

### Stack

- Astro 7 (lockfile `7.4.1`) with MDX content collections
- TypeScript, strict; frontmatter validated by Zod at build
- Vanilla CSS with `color-mix()` — no Tailwind, no UI framework
- Node `>=22.12.0` (`engines`); `.nvmrc` is `22.22.0`; CI uses Node 22
- Package manager: npm (`packageManager`: `npm@11.5.2`)
- Satori + `@resvg/resvg-js` for per-entry OG images
- d3-geo + topojson-client + world-atlas for maps
- Self-hosted fonts: Rajdhani, Sorts Mill Goudy, Anonymous Pro
- Playwright e2e, Lighthouse CI, Prettier (`prettier-plugin-astro`)

`functions/` is excluded from the root `tsconfig.json` and has its own
`functions/tsconfig.json`.

### Layout

```
src/content/monsters/<slug>.mdx     # entries (published and draft)
src/content/glossary/<slug>.mdx
src/content.config.ts               # Zod schemas
src/config/site.ts                  # URL, social, contact, newsletter, analytics
src/config/guide-notes.ts           # bookmark “How to get around” copy
src/assets/illustrations/<slug>.png
src/styles/field-manual.css         # shared notebook chrome
src/styles/pages/<slug>.css         # per-entry :root paper/ink tokens
src/styles/pages/_draft.css         # shared tokens for every draft
src/pages/[...slug].astro           # published entry route
src/pages/drafts/                   # draft previews (dev / PUBLISH_DRAFTS builds)
src/pages/pocket/[slug].astro       # published A5 pocket guides
src/pages/states.astro              # UI-state specimens (noindex)
src/pages/offline.astro             # offline navigation fallback (noindex)
docs/ui-states.md                   # UI states, offline, ads, theme, bookmark
functions/api/posts/[slug]/comments.ts
functions/admin/comments.ts         # moderation UI at /admin/comments
migrations/0001_init.sql
.github/workflows/ci.yml
```

The Decap CMS editor at `/admin/` was removed on 2026-12-17. Entries are
edited as MDX. `/admin/comments` is a separate Pages Function.

## Commands

| Command                | Action                                          |
| :--------------------- | :---------------------------------------------- |
| `npm install`          | Install dependencies                            |
| `npm run dev`          | Dev server at `localhost:4321` (drafts visible) |
| `npm run build`        | Production build to `./dist/` (drafts withheld) |
| `npm run preview`      | Preview the production build                    |
| `npm run check`        | `astro check`                                   |
| `npm run format`       | Prettier write                                  |
| `npm run format:check` | Prettier check (CI)                             |
| `npm run test:e2e`     | Playwright against `npm run preview`            |
| `npm run lhci`         | Lighthouse CI against `./dist/`                 |

`npm run test:e2e` needs a prior build: Playwright’s `webServer` runs
`npm run preview`. Draft tests skip unless the build and the test run both
have `PUBLISH_DRAFTS=1`:

```sh
PUBLISH_DRAFTS=1 npm run build && PUBLISH_DRAFTS=1 npm run test:e2e
```

CI (`.github/workflows/ci.yml`) on every PR and push to `main`:

1. **build** (`ubuntu-latest`) — `check`, `build` with `PUBLISH_DRAFTS=1`,
   `format:check`; uploads `dist/`
2. **e2e** (`ubuntu-24.04`) — Playwright Chromium against that artifact,
   with `PUBLISH_DRAFTS=1`
3. **lighthouse** (`ubuntu-latest`) — accessibility and SEO ≥ 0.9 (error);
   performance and best practices ≥ 0.9 (warn)

## Deploy and review

- Cloudflare Pages builds `npm run build` and publishes `dist/` on every
  push to `main`. Pages Functions in `functions/` deploy with the site.
- Cloudflare Pages does **not** set `PUBLISH_DRAFTS`, so neither the live
  site nor a preview deploy includes `/drafts/`.
- Open a PR. Wait for CI. The owner reviews the PR and the preview before
  merge. Do not merge. Do not push to `main`.

## Content model

Monster entries live in `src/content/monsters/<slug>.mdx`. Schema:
`src/content.config.ts`. Default `status` is `draft`.

On current `main` there are 45 MDX entries: 35 `published` and 10 `draft`.
Recount before relying on those numbers.

Published entries are included when `status: 'published'` and
`publishDate` is missing or not in the future. That filter is applied on
the entry route, pocket guides, OG images, `/entries`, `/sightings`,
`/most-dangerous`, seasons, bibliography, and RSS. `RelatedEntries` currently
filters on `status === 'published'` only.

Drafts:

- Same collection, `status: 'draft'`
- Preview routes: `/drafts/`, `/drafts/<slug>/`, `/drafts/<slug>/pocket/`
- Previews are `noindex`, have no canonical URL, and are excluded from the
  sitemap (`astro.config.mjs`) and `public/robots.txt`
- `npm run dev` still serves them
- `npm run build` deletes `drafts/` from the output unless
  `PUBLISH_DRAFTS=1` (`withholdDrafts` in `astro.config.mjs`)
- Draft MDX imports `src/styles/pages/_draft.css`
- Keep unfinished prose marked TODO and use the `draft` encounter verdict
  until sources are checked

Glossary terms live in `src/content/glossary/<slug>.mdx`.

Site-wide settings live in `src/config/site.ts`: `site.url`, name, tagline,
description, social URLs, `contact.email`, `contact.correctionsEmail`,
newsletter, analytics token, Turnstile site key, and the “coming soon” card.
On current `main`, `contact.email` is `key.devs.key@gmail.com` and
`contact.correctionsEmail` is `corrections@monstersurvivalguide.show`.
Those addresses render on `/about/` and `/terms/`.

## Publishing an entry

1. Finish `src/content/monsters/<slug>.mdx`. Copy a published entry such as
   `wendigo.mdx` for imports and section structure. Set `status: 'published'`
   and a `publishDate` that is not in the future.
2. Add `src/styles/pages/<slug>.css` with that entry’s `:root` tokens.
   Change the MDX import from `_draft.css` to `<slug>.css`.
3. Keep `src/assets/illustrations/<slug>.png` and
   `illustration.src: /illustrations/<slug>.png`. Follow the illustration
   rules below. New monster drawings are supplied by the owner from ChatGPT.
   Do not generate or source that artwork in an agent session. If the PNG is
   not in the repo yet, leave the illustration frontmatter in place;
   `InkIllustration` renders an empty art slot until the file arrives.
4. Point Six Rules at the published pocket guide:
   `pocketHref="/pocket/<slug>/"`. Drafts use `/drafts/<slug>/pocket/`.
5. Add the slug to `ALLOWED_SLUGS` in
   `functions/api/posts/[slug]/comments.ts`. Comments 400 without it.
6. `/entries`, `/sightings`, RSS, sitemap, related entries, and
   `/og/<slug>.png` pick the entry up from the collection.
7. Run `npm run check`, `npm run format:check`, and a drafts-inclusive
   build + e2e if you touched drafts or reading layout.
8. Open a PR. Do not merge.

To keep an entry unpublished: leave `status: 'draft'`, or set
`status: 'published'` with a future `publishDate`.

## Gotchas

### Canonical site URL

`src/config/site.ts` sets `site.url` to `https://monster-survival-guide.com`.
`astro.config.mjs` sets Astro’s `site` from that value. Canonical URLs,
Open Graph URLs and images, JSON-LD, the sitemap, and RSS all depend on it.
Keep that origin. `public/robots.txt` already points the sitemap at
`https://monster-survival-guide.com/sitemap-index.xml`.

### Comment slug allowlist

`ALLOWED_SLUGS` in `functions/api/posts/[slug]/comments.ts` must list every
published slug. GET and POST return 400 for any other slug.

On current `main` the allowlist matches the 35 published entries, including
`ogopogo`, `la-llorona`, `nuckelavee`, `kuchisake-onna`, `pope-lick-monster`,
`beast-of-gevaudan`, and `mapinguari`. Those seven were missing after they
were published; commit `b9dffd4` added them. Update the set whenever an
entry is published or unpublished.

### E2E runner pin

The e2e job is pinned to `ubuntu-24.04`. The workflow comment says
`ubuntu-latest` moved to Ubuntu 26.04, and the Playwright this repo pins
(`@playwright/test` 1.59.1) cannot install Chromium there. Leave the pin
until Playwright is upgraded to a release that can.

### Contact and social

Social links and contact emails live in `src/config/site.ts`. A `null`
social URL hides that footer icon. Change addresses there, not in page
markup.

### Comments moderation

`functions/admin/comments.ts` serves `/admin/comments`. It is password-gated
(`ADMIN_PASSWORD`) with an HMAC-signed HttpOnly cookie (`ADMIN_SECRET`) and
reads/writes D1 table `comments` (`migrations/0001_init.sql`). The page
follows `prefers-color-scheme` for light and dark paper. Optional Pages env:
`COMMENTS_REQUIRE_APPROVAL=1`, `IP_HASH_SECRET`, `TURNSTILE_SECRET`.
Turnstile’s public site key is in `src/config/site.ts`.

### Draft builds

Do not set `PUBLISH_DRAFTS=1` on Cloudflare. CI sets it so draft tests can
run against a real build. A local `npm run build` without the variable
drops `/drafts/`.

## Writing and design

Voice is a field manual written as a journal: first person, specific,
honest about thin records. Fear and information are treated as opposites.
The About page lists the editorial standards: two cited cases, verdict
labels, cultural sources first, no invented corroboration, six rules that
earn their place, corrections welcomed. Encounter verdicts are
`verified`, `documented`, `firsthand`, `folklore`, `lore`, `cultural`, or
`draft`. `recordKind` is `reported`, `folklore`, or `constructed`.
Wikipedia is not used as a citation of record (see README rejected
directions).

### Encounter sourcing rule

The owner set this rule on 2027-01-02. Apply it to every new entry.

- Prefer two distinct documented pre-2020 encounters with witnesses: named
  witnesses, or identifiable first-hand accounts in newspapers, police or
  court records, ship logs, folklore archives, or archived first-person
  posts. Give the date, place, and witness as recorded.
- When those witnessed encounters run out, folklore accounts recorded
  before 2020 are also allowed, even without named witnesses, as long as
  they are cited and presented as recorded folklore.
- First-person accounts posted before 2020 on forums and similar sites are
  valid sources, including Reddit, 4chan archives, paranormal forums, and
  sighting databases. Cite each with a link and, where possible, an
  archived copy. Fiction-origin monsters and creepypasta are not excluded
  for that origin alone.
- Every encounter, folklore account, or forum post must have been recorded
  and published before 2020. Cite sources published before 2020. Prefer
  primary or contemporaneous sources. Use Wikipedia only to find sources,
  never as the citation. Prefer sources from the cultures whose traditions
  are described.
- Open and verify every source. Never invent names, dates, quotes, details,
  citations, URLs, posts, or forum accounts. If a detail cannot be
  verified, leave it out.
- When a monster is known to have originated as fiction or a hoax, say so
  in its origins section and present the posts as accounts people shared,
  not as proven fact. Present witnessed encounters as what witnesses
  reported, and folklore as recorded folklore. Note significant disputes or
  explanations. Do not invent sensory details, dialogue, weaknesses, or
  behaviours. Where the template expects something the record does not
  support, draw only on documented tradition or say plainly that none is
  recorded. Base the cold open on a documented encounter, a recorded
  folklore account, or a cited pre-2020 post. Paraphrase; keep quotes
  short.

Design is one notebook column on a dark walnut surround:

- Shared layout in `src/styles/field-manual.css`; notebook width `850px`
  in `src/styles/notebook-motion.css`
- Each page sets paper tokens on `:root` (`--paper`, `--ink`, `--warn`,
  `--redact`, …). Index pages use light cream (`#f0ead8`). Entries range
  from pale paper (`mothman` `#f2ede4`, `wendigo` `#eef0f4`) to darker
  aged or sooted paper (`the-rake` `#d8d2c4`, `spring-heeled-jack`
  `#d9cdb6`). Drafts share `_draft.css` (`#ece6d6`).
- Dark classification bars (`--redact`) sit at the top and bottom of the
  document. Initial `theme-color` is `#1a1610`; the Paper switch retints it.
- Site-wide Paper switch: Light, Dark, Device. It lives inside the notebook
  bookmark, not in the page chrome. Details: `docs/ui-states.md`.
- Keep uncaptioned doodles, quiet in-flow contents, and circled rule
  numbers. Do not introduce page-specific wrapper widths.
- Pocket guides keep A5 print dimensions.

## UI states, bookmark, and theme

Read [`docs/ui-states.md`](docs/ui-states.md) before changing interface
states, the comments ledger panels, `/states/`, the offline banner or
service worker, AdSense slot collapse, the notebook bookmark, or the Paper
switch. Use `UiState` for the seven states: empty, loading, error, success,
disabled, offline, skeleton.

Edit bookmark copy in `src/config/guide-notes.ts`. The closed tab is named
`How to get around`. Keep one theme mechanism: `ThemeScript` in `<head>`,
the Paper switch inside the bookmark, and `localStorage['msg-theme']`.

## Illustrations

Apply this direction whenever creating or replacing a monster drawing.
The user established it on 2026-10-20.

### Visual references

Use the **original eight published drawings** in `src/assets/illustrations/`
as the visual standard: `wendigo.png`, `slenderman.png`,
`black-eyed-children.png`, `mothman.png`, `beast-of-bray-road.png`,
`jersey-devil.png`, `skinwalker.png`, and `the-rake.png`.
Inspect them and supply relevant originals as image-generation style references.
Do not reinterpret the style from the word “rough” alone.

### Required character

- A writer's hand-drawn black-ink doodle inside a monster journal.
- Keep recognizable anatomy, distinguishing features, and enough internal
  detail to match the original eight. **Rough does not mean simplistic,
  barely visible, or an outline icon.**
- Use thin, scratchy, broken and overlapping pen strokes, searching contours,
  small corrections, and unfinished edges that fade into disconnected marks.
- Retain texture and form through selective linework. Shading is light,
  scattered, and limited: a little open hatching, with generous unmarked areas.
  Avoid dense hatching, heavy shadow masses, smoothly shaded faces, or filled
  hair and bodies.
- Keep the drawing substantial and legible at the site's actual display size.
  Match the originals' framing and scale, usually a partial figure or study.
- Use a genuinely transparent PNG, including unmarked areas inside the figure,
  so the notebook paper shows through. Black ink only.
- No color rendering, polished final inking, vector-clean contours, photorealism,
  painted grayscale, paper baked into the image, borders, or sticker outlines.
- No titles, captions, labels, signatures, or text on or beside the artwork.
  Descriptive accessible alt text is appropriate.

### Review

Compare new drawings side by side with the original eight on the notebook's
paper background and at their actual page size. Check detail, line weight,
roughness, and shading together. Do not solve excess shading by deleting the
creature's features or reducing it to a handful of faint lines.

Keep the page's notebook character and uncaptioned doodles when integrating
artwork. Source-context notes belong to the entry's text, not an artwork title.

## Rights

`LICENSE`: all rights reserved. The repository is not open source. Site
terms are `/terms/` (`src/pages/terms.astro`).

## Open work

Open PRs against `main` as of these notes. Do not merge them from an agent
session. Each PR’s own description is the detailed record.

PR #9 (UI states, theme switch, bookmark) and PR #10 (contact email) have
merged. Their behaviour is documented above and in `docs/ui-states.md`.

### PR #6 — site description

https://github.com/Keyych/monster-survival-guide/pull/6  
`plain-description`: one-line change to `site.description` in
`src/config/site.ts` so the meta description, JSON-LD, and RSS say the
site is a written field guide.

### PR #8 — moderation login hardening

https://github.com/Keyych/monster-survival-guide/pull/8  
`admin-login-hardening`: rate-limit wrong passwords on `/admin/comments`,
expire the session cookie, and stop trusting `X-Forwarded-For` for the
comment rate limit.

## Notes from other PRs

Add a short subsection here when a later PR needs agent-facing notes that
do not belong in Open work.
