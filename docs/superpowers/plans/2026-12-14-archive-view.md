# "From the archives" view: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Posts flagged `archived: true` move to a separate archive view
at `/archive`. A filing-cabinet control in the top-left corner switches
into and out of it. Archive pages look like crumpled newsprint.

**Architecture:**
- One `getVisiblePosts(view)` helper decides which posts each route
  sees.
- `BaseLayout` works out the view from the URL, then sets
  `data-view="archive"` on `<html>` and renders the cabinet and the
  paper layers.
- Everything visual is CSS keyed on `data-view`, `data-mode` and media
  queries. The cabinet ships no JavaScript.

**Tech Stack:** Astro 7 (static output), plain CSS, `@playwright/test`
(new), `sharp` (texture conversion), yarn, Node from nvm's default
alias (the repo has no `.nvmrc`).

**Spec:** `docs/superpowers/specs/2026-12-14-archive-view-design.md`

## Global Constraints

- Never run `git commit`, `git push`, `git init` or create branches.
  Leave every change uncommitted for the user to review.
- No code comments, and no single-letter or unclear names.
- Use yarn, never npm. Use plain CSS with the existing CSS variables.
  Use `.astro` components; the cabinet and paper add no client
  JavaScript.
- Never modify `src/content/` (content from a private repo). Test
  fixtures are invented placeholder posts in `tests/fixtures/posts/`.
- Present-mode label: `from the archives`. Archive-mode label:
  `back to the present`. Archive page `<title>`:
  `from the archives — unstructured`. Archive page heading:
  `from the archives`.
- The narrow-screen breakpoint is 75rem (1200px). It appears in both
  `ShrinkingTitle.astro` and `ArchiveToggle.astro`, and the two must
  match.
- Archive paper colours:
  - light: bg `#ebebe8`, text `#1b1b1a`, muted `#5c5c59`, border `#c9c9c5`
  - dark: bg `#222221`, text `#e4e2dc`, muted `#9b9993`, border `#3b3b39`
- Cabinet timing: 380ms with `var(--glide-easing)`, where
  `--glide-easing` is `cubic-bezier(0.2, 0.7, 0.2, 1)`. Define it in
  the component; it is currently scoped to `Wordmark.astro`.
- After every UI change, check it in the browser: the console must have
  no errors or warnings, and the layout must work at 375px and 1440px.

## Review Focus

1. **Real content has no archived posts yet.** `yarn build` with
   today's content must still succeed and produce an `/archive` page
   with the heading and an empty list (Task 5, step 4).
2. **Trailing slash.** `/archive/` must count as archive mode, with
   archive paper and an open cabinet (Task 2 test
   `trailing slash is archive mode`).
3. **Switching theme inside the archive.** Clicking ● on `/archive`
   must swap light-grey paper for dark-grey straight away, never black
   or white (Task 4 test `theme toggle switches archive paper`).
4. **Keyboard use.** The cabinet is the first stop when tabbing, and
   Enter follows it (Task 2 test `keyboard reaches and follows the
   cabinet`).
5. **No flash of the wrong paper.** `data-view="archive"` must be in
   the server HTML, not added by a script (Task 4 test
   `archive view is set in server HTML`).

---

## File map

| File | Responsibility |
|---|---|
| `REQUIREMENTS.md` | The 16 requirements from the spec, ticked as they pass |
| `playwright.config.ts` | Starts a fixture-backed dev server and defines the desktop and mobile projects |
| `tests/fixtures/posts/**` | Invented posts covering current, archived and draft |
| `src/lib/posts.ts` | `PostView`, `getVisiblePosts`, `isArchivePath` |
| `src/components/ArchiveToggle.astro` | The cabinet link: SVG, label and all its CSS |
| `src/components/PaperTexture.astro` | The two fixed texture layers |
| `scripts/generate-paper-textures.mjs` | Renders the texture SVGs to WebP files in `public/textures/` |
| `tests/*.spec.ts` | One spec per task's requirements |

---

### Task 1: Archived flag, routes and test harness (requirements 1–4)

**Files:**
- Create: `REQUIREMENTS.md`, `playwright.config.ts`, `src/lib/posts.ts`,
  `src/pages/archive/index.astro`, `src/pages/archive/[slug].astro`,
  `tests/archive-routes.spec.ts`, and the fixtures:
  - `tests/fixtures/posts/current-fixture/current-fixture.mdx`
  - `tests/fixtures/posts/archived-fixture-newer.mdx`
  - `tests/fixtures/posts/archived-fixture-older.mdx`
  - `tests/fixtures/posts/archived-draft-fixture.mdx`
  - `tests/fixtures/posts/current-draft-fixture.mdx`
- Modify: `package.json`, `.gitignore`, `astro.config.ts`,
  `src/content.config.ts`, `src/types/content.ts`,
  `src/components/PostList.astro`, `src/pages/index.astro`,
  `src/pages/posts/[slug].astro`

**Interfaces:**
- Produces, in `src/lib/posts.ts`:
  - `export type PostView = 'present' | 'archive'`
  - `export async function getVisiblePosts(view: PostView): Promise<CollectionEntry<'posts'>[]>`
    returns posts where `!draft`, with `archived` true for `'archive'`
    and false for `'present'`.
  - `export function isArchivePath(pathname: string): boolean` is true
    for `/archive`, `/archive/` and anything under `/archive/`. It is
    false for everything else, including `/archived`.
- Produces: `PostList` prop `basePath?: '/posts' | '/archive'`, default
  `'/posts'`.
- Produces: the fixture slugs and titles that later tests use:

  | Slug | Title | Archived | Draft | `pubDate` |
  |---|---|---|---|---|
  | `current-fixture` | Current fixture post | no | no | 2026-01-10 |
  | `archived-fixture-newer` | Archived fixture newer | yes | no | 2016-05-01 |
  | `archived-fixture-older` | Archived fixture older | yes | no | 2012-03-01 |
  | `archived-draft-fixture` | Archived draft fixture | yes | yes | 2015-01-01 |
  | `current-draft-fixture` | Current draft fixture | no | yes | 2026-02-01 |

  Each fixture has a one-line description, `tags: ["fixture"]` and a
  short paragraph of invented filler.

- [ ] **Step 1: Write `REQUIREMENTS.md`**

  Copy the spec's 16 numbered requirements as an unticked `- [ ]`
  checklist under a "From the archives" heading. Add a line saying the
  tests run with `yarn test`.

- [ ] **Step 2: Install the harness**

  1. Run `yarn add -D @playwright/test sharp@^0.35.4`.
  2. Run `yarn playwright install chromium`.
  3. Add `"test": "playwright test"` to the `package.json` scripts.
  4. Add `test-results/`, `playwright-report/` and
     `node_modules/.astro-tests/` to `.gitignore`.

  Expected: `yarn playwright --version` prints a version.

- [ ] **Step 3: Make the content folder configurable, and isolate the test cache**

  1. `src/content.config.ts`: set the glob `base` to
     `process.env.POSTS_DIR ?? './src/content/posts'`.
  2. `src/content.config.ts`: add
     `archived: z.boolean().optional().default(false)` to the schema.
  3. `src/types/content.ts`: add `archived?: boolean`.
  4. `astro.config.ts`: add
     `cacheDir: process.env.POSTS_DIR ? './node_modules/.astro-tests' : undefined`.
     A second dev server otherwise clears the shared content store,
     which was seen during planning.

- [ ] **Step 4: Write `playwright.config.ts`**

  - `testDir: 'tests'`, `fullyParallel: true`.
  - `webServer`:
    - `command: 'yarn astro dev --port 4322 --ignore-lock --force'`
    - `env: { POSTS_DIR: './tests/fixtures/posts' }`
    - `url: 'http://localhost:4322'`
    - `reuseExistingServer: false`
    - `timeout: 120000`
    - `--ignore-lock` keeps it in the foreground alongside a running
      `yarn dev`.
  - `use.baseURL: 'http://localhost:4322'`.
  - Projects:
    - `desktop`: Desktop Chrome, viewport 1440×900.
    - `mobile`: viewport 375×812, `isMobile: true`, `hasTouch: true`,
      `deviceScaleFactor: 2`.

- [ ] **Step 5: Write the fixtures** (frontmatter per the table above).

- [ ] **Step 6: Write the failing tests in `tests/archive-routes.spec.ts`**

```ts
test('home page lists current posts only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.post-entry h2')).toHaveText(['Current fixture post']);
});

test('archive lists archived posts newest first', async ({ page }) => {
  await page.goto('/archive');
  await expect(page).toHaveTitle('from the archives — unstructured');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('from the archives');
  await expect(page.locator('.post-entry h2')).toHaveText(['Archived fixture newer', 'Archived fixture older']);
  expect(await page.locator('.post-entry > a').evaluateAll((links) => links.map((link) => link.getAttribute('href'))))
    .toEqual(['/archive/archived-fixture-newer', '/archive/archived-fixture-older']);
});

test('archived post renders under /archive', async ({ page }) => {
  const response = await page.goto('/archive/archived-fixture-newer');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Archived fixture newer');
});

test('posts never cross between /posts and /archive', async ({ request }) => {
  expect((await request.get('/posts/archived-fixture-newer')).status()).toBe(404);
  expect((await request.get('/archive/current-fixture')).status()).toBe(404);
});

test('drafts appear nowhere', async ({ request }) => {
  expect((await request.get('/posts/current-draft-fixture')).status()).toBe(404);
  expect((await request.get('/archive/archived-draft-fixture')).status()).toBe(404);
});
```

- [ ] **Step 7: Run them and check they fail**

  Run: `yarn test tests/archive-routes.spec.ts --project=desktop`

  Expected: FAIL. The home list includes "Archived fixture …" titles,
  and `/archive` returns 404.

- [ ] **Step 8: Implement**

  1. Write `src/lib/posts.ts` per the Interfaces block.
  2. Switch `index.astro` and `posts/[slug].astro` to
     `getVisiblePosts('present')`.
  3. `archive/[slug].astro` mirrors `posts/[slug].astro`, using
     `getVisiblePosts('archive')`.
  4. `archive/index.astro` mirrors `index.astro`:
     - pass `title="from the archives — unstructured"` to `BaseLayout`
     - add `<h1 class="archive-heading">from the archives</h1>` inside
       a column with `max-width: 42rem; margin: 0 auto; padding: 2rem 1.5rem 0`
     - h1 font size `clamp(2rem, 1.5rem + 2.5vw, 3rem)`, as in
       `PageLayout`
     - render `<PostList posts={posts} basePath="/archive" />`
  5. `PostList` builds each href as `${basePath}/${post.id}`.

- [ ] **Step 9: Run the tests and check they pass**

  Run: `yarn test tests/archive-routes.spec.ts`

  Expected: PASS in both projects.

- [ ] **Step 10: Check in the browser, then hand over**

  1. `yarn build` succeeds.
  2. Tick requirements 1–4 in `REQUIREMENTS.md`.
  3. Leave everything uncommitted.

---

### Task 2: The filing-cabinet control (requirements 5–9, 11)

**Files:**
- Create: `src/components/ArchiveToggle.astro`, `tests/archive-toggle.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`

**Interfaces:**
- Consumes: `isArchivePath(pathname)` from Task 1.
- Produces: in `BaseLayout`,
  `const view: PostView = isArchivePath(Astro.url.pathname) ? 'archive' : 'present'`.
  Task 4 reuses it.
- Produces: `<ArchiveToggle view={view} />` with prop
  `view: PostView`, rendered as the **first** child of `<body>`, before
  `ThemeToggle`, so it is the first tab stop.
- Produces: `const hasArchivedPosts = (await getVisiblePosts('archive')).length > 0`
  in `BaseLayout`. `ArchiveToggle` renders only when it is true
  (requirement 16).
- Produces this markup, which the tests and Task 3 rely on:
  - `a.archive-toggle[data-mode]`
    - `data-mode` is `present` or `archive`
    - `href` is `/archive` or `/`
    - `aria-label` is the label for that mode
  - inside it: `svg.cabinet`, then `span.archive-label-clip`
    (`aria-hidden="true"`) containing `span.archive-label`
  - inside the SVG: `g.drawer-top` containing `path.folder-tab`
- The SVG and present-mode CSS come verbatim from the spec section
  "Reference: the approved cabinet".
- Position: `position: fixed; top: 1.5rem; left: 1.5rem; z-index: 100; height: 2rem`.

- [ ] **Step 1: Write the failing tests in `tests/archive-toggle.spec.ts`**

  Use a helper `openState(page)` that returns
  `getComputedStyle(drawer).transform !== 'none'` for
  `.archive-toggle .drawer-top`. Tests marked "desktop" call
  `test.skip(testInfo.project.name !== 'desktop')`, and "mobile" ones
  the reverse.

```ts
test('cabinet mirrors the theme toggle on every page', ...)
// For each path in ['/', '/about', '/posts/current-fixture', '/archive', '/archive/archived-fixture-newer']:
// the cabinet's bounding box top equals the theme toggle's top (±1px),
// and the cabinet's left edge equals viewportWidth − the toggle's right edge (±1px).

test('present mode leads to the archive', ...)
// On '/': getByRole('link', { name: 'from the archives' }) has href '/archive' and data-mode 'present'.

test('archive mode leads home', ...)
// On '/archive' and '/archive/archived-fixture-newer': getByRole('link', { name: 'back to the present' }) has href '/' and data-mode 'archive'.

test('trailing slash is archive mode', ...)
// On '/archive/': data-mode is 'archive'.

test('hover opens the drawer and reveals the label (desktop)', ...)
// On '/': at rest, openState is false and the .archive-label-clip width is ≤ 1px.
// After hover, openState is true, .archive-label has opacity '1', and its text is 'from the archives'.

test('archive cabinet rests open and closes on hover (desktop)', ...)
// On '/archive': at rest, openState is true.
// After hover, openState is false and the label 'back to the present' has opacity '1'.

test('keyboard reaches and follows the cabinet (desktop)', ...)
// On '/': press Tab, and the focused element is a.archive-toggle with label opacity '1'.
// Press Enter, and the URL ends with '/archive'.

test('touch screens show only the icon (mobile)', ...)
// matchMedia('(hover: hover)').matches is false and the label clip width is ≤ 1px.
// Tapping the cabinet goes to '/archive'.

test('reduced motion removes the animation', ...)
// After emulateMedia({ reducedMotion: 'reduce' }), .archive-label and .drawer-top
// have computed transition-duration '0s'.

test('cabinet follows the theme colours', ...)
// In light and dark themes (set localStorage 'theme' with addInitScript), the cabinet's
// computed color equals the computed --color-text of <html>.
```

  For requirement 16, add a separate spec, `tests/archive-hidden.spec.ts`.
  It runs only in a third project, `no-archive`: desktop, `baseURL`
  `http://localhost:4323`. That project is backed by a second
  `webServer` on port 4323 with
  `POSTS_DIR=./tests/fixtures/posts-without-archive`, which holds one
  post: `only-current-fixture`, "Only current fixture".
  - The `desktop` and `mobile` projects set
    `testIgnore: 'archive-hidden.spec.ts'`.
  - The `no-archive` project sets `testMatch: 'archive-hidden.spec.ts'`.
  - `astro.config.ts`'s `cacheDir` becomes
    `./node_modules/.astro-tests/<basename of POSTS_DIR>`, so the two
    test servers never share a cache.

```ts
test('cabinet is hidden when there are no archived posts', ...)
// For '/', '/about', '/posts/only-current-fixture' and '/archive': .archive-toggle has count 0.

test('empty archive still builds', ...)
// '/archive' returns 200, its h1 is 'from the archives', and .post-entry has count 0.
```

- [ ] **Step 2: Run them and check they fail**

  Run: `yarn test tests/archive-toggle.spec.ts tests/archive-hidden.spec.ts`

  Expected: FAIL, because `.archive-toggle` is not found.

- [ ] **Step 3: Implement `ArchiveToggle.astro` and wire it into `BaseLayout`**

  - Hover rules sit inside `@media (hover: hover)`. `:focus-visible`
    rules sit outside it.
  - Present mode at rest uses the closed values; hover or focus uses
    the open values.
  - Archive mode reverses this, so its resting state is the open one.
  - `@media (prefers-reduced-motion: reduce)` sets
    `transition-duration: 0s` on all animated parts.
  - Label: body font, 0.875rem, lowercase, `--color-text`.
  - Below 75rem, `.archive-label` gets
    `background-color: var(--color-bg); padding-right: 0.5rem`.
  - Focus ring: `outline: 2px solid var(--color-text); outline-offset: 2px`.

- [ ] **Step 4: Run the tests and check they pass**

  Run: `yarn test tests/archive-toggle.spec.ts tests/archive-hidden.spec.ts`

  Expected: PASS in every project that runs each spec.

- [ ] **Step 5: Check in the browser**

  1. Hover the cabinet and tab to it at 1440px.
  2. Check both themes.
  3. The console has no errors or warnings.
  4. Tick requirements 5–9, 11 and 16. Leave everything uncommitted.

---

### Task 3: The wordmark inset on narrow screens (requirement 10)

**Files:**
- Modify: `src/components/ShrinkingTitle.astro`
- Create: `tests/archive-layout.spec.ts`

**Interfaces:**
- Consumes: `.archive-toggle .cabinet`, `.archive-label-clip` and
  `.archive-label` from Task 2, and `#shrinking-link`, the wordmark on
  every page.

- [ ] **Step 1: Write the failing tests in `tests/archive-layout.spec.ts`**

  These run in the desktop project only and resize the viewport
  themselves. Each test starts with
  `test.skip(testInfo.project.name !== 'desktop')`.

```ts
const widths = [320, 375, 414, 600, 768, 1024, 1199, 1200, 1280, 1440, 1920];
const paths = ['/', '/archive', '/posts/current-fixture', '/archive/archived-fixture-newer'];

test('cabinet never overlaps the wordmark at rest', ...)
// For every width × path:
// - set viewport { width, height: 900 }
// - add a 3000px-tall body::after so the page can scroll
// - assert the cabinet and #shrinking-link boxes don't intersect, once at
//   scrollY 0 and again after scrolling to 2000 and waiting 400ms

test('expanded label stays clear of the wordmark from 1200px', ...)
// For widths 1200, 1280, 1440 on '/' and '/posts/current-fixture':
// hover the cabinet; the .archive-label-clip box doesn't intersect #shrinking-link.

test('below 1200px the expanded label sits on solid paper', ...)
// At width 1024 on '/': the computed background-color of .archive-label
// equals the computed --color-bg.
```

- [ ] **Step 2: Run them and check they fail**

  Run: `yarn test tests/archive-layout.spec.ts --project=desktop`

  Expected: FAIL at 320–600 and 1024.

- [ ] **Step 3: Implement the inset in `ShrinkingTitle.astro`**

  1. Below 75rem, `.masthead` sets
     `--wordmark-fit: calc((100vw - 9.5rem) / 7)` and
     `.masthead-column` sets `padding-left: 4.5rem`.
  2. Change the hanging-`{un}` rule from `min-width: 60rem` to
     `min-width: 75rem`.
  3. If a width still overlaps, adjust the padding or breakpoint. Keep
     `ArchiveToggle.astro` and the test widths in step with any change.

- [ ] **Step 4: Run the tests and check they pass**

  Run: `yarn test tests/archive-layout.spec.ts --project=desktop`

  Expected: PASS.

- [ ] **Step 5: Check in the browser**

  1. Take screenshots of `/` and a post at 375px and 1440px. The
     wordmark still looks right, decodes on load, and folds on post
     pages.
  2. Tick requirement 10. Leave everything uncommitted.

---

### Task 4: Newspaper paper in the archive (requirements 13–15)

**Files:**
- Create:
  - `scripts/generate-paper-textures.mjs`
  - `public/textures/paper-grain.webp`
  - `public/textures/paper-creases-light.webp`
  - `public/textures/paper-creases-dark.webp`
  - `src/components/PaperTexture.astro`
  - `tests/archive-paper.spec.ts`
- Modify: `src/layouts/BaseLayout.astro`, `src/styles/global.css`

**Interfaces:**
- Consumes: `view` from Task 2's `BaseLayout`.
- Produces: `<html lang="en" data-view={view === 'archive' ? 'archive' : undefined}>`.
- Produces: `{view === 'archive' && <PaperTexture />}`, rendering
  `div.paper-layer.paper-grain` and `div.paper-layer.paper-creases`
  (`aria-hidden="true"`) as direct children of `<body>`.

- [ ] **Step 1: Write the failing tests in `tests/archive-paper.spec.ts`**

```ts
test('archive view is set in server HTML', ...)
// (await request.get('/archive')).text() contains 'data-view="archive"';
// the text of '/' doesn't.

test('archive pages use grey paper in both themes', ...)
// On '/archive' and '/archive/archived-fixture-newer':
// - light: body background-color is 'rgb(235, 235, 232)'
// - dark: body background-color is 'rgb(34, 34, 33)'
// - .paper-grain has mix-blend-mode 'overlay'
// - .paper-creases has 'multiply' in light, 'soft-light' in dark
// - each layer's background-image contains '/textures/'

test('theme toggle switches archive paper', ...)
// On '/archive' in light: click .theme-toggle, and body background-color becomes 'rgb(34, 34, 33)'.

test('main site keeps its paper and loads no textures', ...)
// For '/', '/about', '/posts/current-fixture': body background is 'rgb(255, 255, 255)' (light)
// or 'rgb(0, 0, 0)' (dark); no .paper-layer elements exist; and no request URL
// (collected with page.on('request')) contains '/textures/'.

test('paper never blocks interaction', ...)
// On '/archive': .paper-layer computed pointer-events is 'none';
// document.elementFromPoint at the centre of the first .post-entry > a is inside that link,
// and at the cabinet's centre it is inside .archive-toggle.

test('texture files are small static images', ...)
// For each of the three files: request.get('/textures/<name>.webp') has status 200,
// content-type 'image/webp', and a body under 100 * 1024 bytes.

test('archive text keeps AA contrast', ...)
// In both themes on '/archive': the contrast ratio of the computed colour of
// '.post-entry p' and of body text against the body background is ≥ 4.5,
// using the WCAG relative-luminance formula.
```

- [ ] **Step 2: Run them and check they fail**

  Run: `yarn test tests/archive-paper.spec.ts`

  Expected: FAIL, because `data-view` and the layers are missing.

- [ ] **Step 3: Write and run `scripts/generate-paper-textures.mjs`**

  1. Use `chromium` from `@playwright/test`. For each source SVG in
     the spec's "Reference: paper texture sources", call `setContent`
     with it at its native size, using `stitchTiles="stitch"` on both
     turbulence filters.
  2. Screenshot it as a PNG buffer, then call
     `sharp(buffer).grayscale().webp({ quality: 80 })`.
  3. Write the files to `public/textures/`:
     - grain: 220px
     - light creases: 900px, `diffuseConstant 1.1`, `elevation 62`
     - dark creases: 900px, `diffuseConstant 1`, `elevation 30`
  4. Run `node scripts/generate-paper-textures.mjs`. Expected: three
     files, each under 100KB. If one is larger, lower the quality.

- [ ] **Step 4: Implement the paper**

  1. In `global.css`, after the existing theme blocks, add
     `[data-view='archive']` with the light colours and
     `[data-view='archive'][data-theme='dark']` with the dark colours.
  2. In `PaperTexture.astro`, style the layers:
     - both: `position: fixed; inset: 0; pointer-events: none; z-index: 90; background-repeat: repeat`
     - grain: `paper-grain.webp`, 220px, `mix-blend-mode: overlay`,
       opacity 0.28 in light and 0.24 in dark
     - creases, light: `paper-creases-light.webp`, 900px, `multiply`,
       opacity 0.5
     - creases, dark: `paper-creases-dark.webp`, 900px, `soft-light`,
       opacity 0.7
  3. Wire `data-view` and `<PaperTexture />` into `BaseLayout`.

- [ ] **Step 5: Run the tests and check they pass**

  Run: `yarn test tests/archive-paper.spec.ts`

  Expected: PASS.

- [ ] **Step 6: Check in the browser**

  1. Compare `/archive` in both themes at 375px and 1440px against the
     approved prototype screenshots: crumpled light and dark.
  2. Scroll a long archived post. It stays smooth, and the console has
     no errors or warnings.
  3. Tick requirements 13–15. Leave everything uncommitted.

---

### Task 5: Docs, full verification and handover (requirement 12)

**Files:**
- Modify: `CLAUDE.md`, `AGENTS.md`, `REQUIREMENTS.md`

- [ ] **Step 1: Update the docs**

  1. `CLAUDE.md`: replace "No test suite — verify changes with
     `yarn build`" with: tests run with `yarn test` (Playwright,
     fixture posts in `tests/fixtures/posts/`, own dev server on port
     4322); `yarn build` must also pass.
  2. `AGENTS.md`:
     - add `archived` to the schema table
     - add `src/lib/`, `archive/` pages, `ArchiveToggle`,
       `PaperTexture`, `tests/`, `public/textures/` and the texture
       script to the directory tree
     - add a short "Archive view" section covering the routes, the
       `data-view` attribute, the 75rem inset breakpoint (kept in sync
       across two files) and how to regenerate textures
     - list `yarn test` in Commands

- [ ] **Step 2: Run the whole suite**

  Run: `yarn test`

  Expected: every spec passes in both projects.

- [ ] **Step 3: Check every requirement by hand**

  1. With the user's normal `yarn dev` on port 4321 and real content,
     walk through every requirement at 375px and 1440px in both
     themes.
  2. The console has no errors or warnings on `/`, `/about`, a post,
     `/archive` and an archived post. Real content has no archived
     posts yet, so add a temporary archived fixture copy only if a
     manual check needs one, and remove it afterwards.

- [ ] **Step 4: Build with real content**

  Run: `yarn build`

  Expected: success. `dist/archive/index.html` exists and contains
  "from the archives" and no `post-entry`. `dist/index.html` contains
  no `archive-toggle`, because real content has no archived posts
  today (requirement 16).

- [ ] **Step 5: Hand over**

  1. Tick requirement 12 and confirm all 16 are ticked.
  2. Report what passes and which files changed.
  3. Leave everything uncommitted for the user.
