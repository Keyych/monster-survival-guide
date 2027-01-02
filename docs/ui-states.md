# UI states, offline handling, ads, theme, and notebook notes

Notes for coding agents updating this site. Keep the field-manual voice: paper,
ink, monospace labels, classification sign-off. Do not invent a second theme
switch or a second state panel.

## `UiState`

Component: `src/components/UiState.astro`. Styles: `src/styles/ui-states.css`.

```astro
<UiState
  kind="empty"
  title="No notes on this page"
  body="Optional supporting sentence."
  kicker="State · Empty"
  status="Empty"
  compact
  hidden
  hook="data-comments-empty"
>
  <!-- optional action slot: Retry, a disabled button, a link -->
</UiState>
```

| Prop       | Use                                                                              |
| ---------- | -------------------------------------------------------------------------------- |
| `kind`     | One of `empty`, `loading`, `error`, `success`, `disabled`, `offline`, `skeleton` |
| `title`    | Required. Deadpan field-manual heading                                           |
| `body`     | Optional. Skeleton draws placeholder rows instead of this text                   |
| `kicker`   | Defaults to `State · {kind}`                                                     |
| `status`   | Classification sign-off. Defaults to `kind`                                      |
| `compact`  | Tighter panel for comments and the offline banner                                |
| `hidden`   | Start hidden; page scripts unhide it                                             |
| `hook`     | Extra data attribute for scripts, e.g. `data-comments-empty`                     |
| `specimen` | Preview only. Drops `role` / `aria-live` so `/states/` stays quiet               |

Live panels use `role="status"` and `aria-live="polite"`. Error and offline use
`role="alert"` and `aria-live="assertive"`. Loading and skeleton motion run only
under `prefers-reduced-motion: no-preference`.

## How to use each state

**Empty.** Nothing to show, and that is a normal result. Comments with an empty
ledger; index or drafts search with no matches. Do not use empty for a failed
fetch.

**Loading.** Work is in flight. Set `aria-busy="true"` on the surrounding
region. Comments show this while `GET /api/posts/<slug>/comments` is open.

**Error.** The request failed and the rest of the page is still usable. Comments
GET/POST failure. Offer Retry. Do not treat offline as a generic error.

**Success.** A write finished. After a comment is filed, or held when
`COMMENTS_REQUIRE_APPROVAL` is on. Hide it again when the visitor edits the form.

**Disabled.** A control cannot be used yet. The Post comment button stays
`disabled` until name and body are filled, while posting, while offline, or when
the ledger is closed (API 400). Use the native `disabled` attribute. The closed
ledger also shows a disabled `UiState`.

**Offline.** The device has no network. Site-wide banner, comments ledger, and
the `/offline/` fallback page. Comments cannot be filed until the line returns.

**Skeleton.** Placeholder shape of content that is still loading. Comments show
skeleton rows under the loading panel. Keep `aria-hidden="true"` on the bars.

## Where the states are wired

| Place                                 | States                                                           |
| ------------------------------------- | ---------------------------------------------------------------- |
| `src/components/CommentSection.astro` | loading, skeleton, empty, error, success, disabled, offline      |
| `src/pages/entries.astro`             | empty, when search/filters match nothing (`[data-filter-empty]`) |
| `src/pages/drafts/index.astro`        | empty, when draft search matches nothing (`[data-draft-empty]`)  |
| `src/components/OfflineBanner.astro`  | offline, site-wide                                               |
| `src/pages/offline.astro`             | offline, navigation fallback                                     |
| `src/pages/states.astro`              | all seven, as specimens                                          |

Comments hooks: `[data-comments-section]`, `[data-comments-loading]`,
`[data-comments-skeleton]`, `[data-comments-empty]`, `[data-comments-error]`,
`[data-comments-offline]`, `[data-comments-closed]`, `[data-comments-success]`,
`[data-comments-submit]`, `[data-comments-retry]`. Do not change comments API
behaviour beyond what these panels need.

## `/states/` preview

`src/pages/states.astro` shows all seven specimens in the Field Manual layout.
It is `noindex`, listed in `public/robots.txt` as disallowed, and filtered out
of the sitemap in `astro.config.mjs`. RSS only lists published monster entries,
so `/states/` is not in the feed either.

Use the Paper switch inside the notebook bookmark on that page. Do not add a
preview-only Light paper / Dark paper toggle.

## Offline banner and service worker

`OfflineBanner.astro` is in `FieldManual.astro`. It listens to
`navigator.onLine` and the `online` / `offline` events, toggles
`[data-offline-banner]`, and sets `html[data-offline]`. The banner is
`position: fixed` so it does not change notebook layout or hash scrolling.

`public/sw.js` is registered from the banner. Navigations are network-first.
Only `/offline/` is cached, and it is served only when a navigation fails.
Entries are not cached, so the notebook does not show a stale page. If service
worker registration fails, the banner still works.

`/offline/` is `noindex`, disallowed in `robots.txt`, and excluded from the
sitemap.

## Ad-slot collapse

`src/components/AdBanner.astro` renders the AdSense strip. Leave the slot in
normal flow while AdSense requests a fill. Do not hide it up front: a
`display: none` or zero-height slot can block the fill request.

`.ad-banner:has(ins[data-ad-status='unfilled'])` hides a no-fill. If AdSense
never sets `data-ad-status`, a 2500ms timeout marks the slot `unfilled` unless
the status is already `filled` or `unfill-optimized`. Print styles hide ads.

## Notebook bookmark and navigation notes

The top-right chrome is a single `i` tab. It opens a ribbon panel with a short
"How to get around" guide: the entry back link, the home-page Menu stamp, and
where contact and Terms live. The Paper switch lives at the foot of that panel,
not in the page chrome.

| File                              | Role                                                       |
| --------------------------------- | ---------------------------------------------------------- |
| `src/config/guide-notes.ts`       | Edit this file to change the three bookmark lines          |
| `src/components/GuideNotes.astro` | Tab, panel, focus handling, Escape / outside click / close |
| `src/styles/guide-notes.css`      | Ribbon look, light/dark tokens, reduced-motion unfold      |

`FieldManual.astro` and `PocketGuide.astro` both mount `GuideNotes`. Keep one
bookmark. Do not put a second Paper switch back in the header or print toolbar.

The closed tab is an oxblood ribbon with a 2px gold edge that follows the
sides and both edges of the V notch. The tab is a real button named
`How to get around`, with `aria-expanded`
and `aria-controls="guide-notes-panel"`. Opening moves focus to the panel title.
Closing with the close control, Escape, or an outside click returns focus to the
tab. Unfold motion runs only under `prefers-reduced-motion: no-preference`.

## Theme toggle

One site-wide Paper switch: Light, Dark, Device. Device is the default and
follows `prefers-color-scheme`. The compact control sits inside the bookmark.

| File                               | Role                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `src/components/ThemeScript.astro` | Inline in `<head>` of `FieldManual.astro` and `PocketGuide.astro`. Runs before first paint            |
| `src/components/ThemeToggle.astro` | Compact Light / Dark / Device control, rendered at the foot of `GuideNotes.astro`                     |
| `src/styles/theme.css`             | Toggle styles, `html[data-theme='dark']` tokens, doodle invert, no-JS `prefers-color-scheme` fallback |

Storage key: `localStorage['msg-theme']` with values `light`, `dark`, or
`system`. Missing or blocked storage is treated as `system`.

Before first paint, `ThemeScript` reads that key, resolves Device against
`matchMedia('(prefers-color-scheme: dark)')`, and sets `data-theme`,
`data-theme-pref`, and `style.colorScheme` on `<html>`. That is what prevents a
flash of the wrong paper.

`ThemeToggle` writes the same key, updates `aria-pressed`, syncs
`meta[name="theme-color"]`, and retints Turnstile when present. While the
preference is `system`, a device scheme change updates the page.

Dark tokens live on `html[data-theme='dark']` so they override per-page `:root`
palettes. Black-ink doodles invert on dark paper
(`.creature-study img`, `.index-study img`, `.pocket-heading img`,
`.rank-study img`). Print clears that filter. Visitors with JavaScript off still
get the `prefers-color-scheme: dark` fallback in `theme.css`.

Any new page chrome must include `ThemeScript` in `<head>` and `GuideNotes` on
the notebook. Check comments, pocket guides, doodles, ad slots, the offline
banner, the bookmark, and `UiState` panels in both themes.

## Tests

- `tests/states.spec.ts` — specimens, sitemap/RSS exclusion, comments cycle,
  search empty, offline banner, reduced motion
- `tests/theme.spec.ts` — Paper switch inside the bookmark, persistence, Device
  matching, no-flash first paint, reduced motion
- `tests/guide-notes.spec.ts` — `i` tab on chrome pages, open/close, focus,
  Escape, outside click, mobile width, reduced motion

CI runs `npm run check`, Prettier, `PUBLISH_DRAFTS=1 npm run build`, and
Playwright.
