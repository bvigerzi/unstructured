# "From the archives" view: design

## Intent

Posts from a previous blog, some from years ago, are coming back to the
site. They don't fit the context of the main page, so they live in a
separate view of the site: the archive. The archive is a mode you
switch into and out of, the way the ● toggle switches the theme, not a
link buried in the footer.

Posts only enter the archive by being marked as archived when they're
added. A current post is never moved there, so no `/posts/*` URL ever
needs a redirect.

## Goals

- A post marked `archived: true` in its frontmatter disappears from the
  home page and `/posts/*`. It is listed at `/archive` and served at
  `/archive/{slug}`.
- `/archive` lists posts the same way the home page does.
- A filing cabinet control in the top-left corner mirrors the ● toggle
  in the top-right. It switches between the main view and the archive.
- It works with a mouse, a keyboard, a touch screen, and with reduced
  motion turned on, in both light and dark themes, from 320px to wide
  desktops.
- Inside the archive, the page looks like old, crumpled newsprint: grey
  paper instead of white or black, with grain and soft creases. The main
  site keeps its crisp white and black.

## Non-goals

- Redirects from `/posts/*` to `/archive/*`.
- RSS, a sitemap, tag pages or search. The site has none of these today.
- Any change to how posts render inside the page body.
- Changes to the content repo beyond adding `archived: true` to the
  revived posts.

## Anti-goals (a failure even if it technically works)

- The cabinet overlaps the wordmark at rest, at any width, on any page,
  at the top or after scrolling.
- The control reads as just another footer link instead of a switch
  between views.
- The paper texture makes archive pages slow to load or scroll, or
  makes long posts harder to read.
- An archived post appears on the home page, or is reachable under
  `/posts/`.

## Constraints

- Astro 7 static output, `.astro` components only, plain CSS with the
  existing CSS variables. No new client framework JavaScript. The
  cabinet's animation is pure CSS.
- Content is gitignored and comes from the content repo. Tests can't
  depend on real posts.
- The repo is public. Test fixtures must be invented placeholder
  posts, never real post content.
- Never run git commit, push or init. The user commits.
- Use yarn and the `.nvmrc` / default nvm Node.

## Approaches considered

Placement went through four rounds, compared with screenshots and live
prototypes in a local comparison server:

1. **Text link left of the ● toggle (original request).** It fits only
   from about 1100px up. Below that the wordmark grows to fill the
   width, and the link collides with it at 375px and 768px. Its
   narrow-screen variants (icon-only, link under the wordmark, a top
   row) all fixed the overlap, but the user didn't like the placement
   overall.
2. **A footer link next to about, odysee and github.** It fits (plain
   "archive" fits at every width), but it doesn't read as an
   alternative view of the site. Rejected.
3. **A filing cabinet in the top-left corner, mirroring the ●
   toggle.** **Chosen.** There were two animation variants: a side view
   (drawer slides right) and a **front view (top drawer pulls toward
   you, folder tab pops up). Front view chosen**, because it reads as a
   cabinet straight away at 32px.
4. **Handling the overlap on narrow screens.** There were two variants:
   a top row with the controls above the wordmark (the header grows
   2.75rem), and an **inset, where the wordmark starts after the cabinet
   and shrinks about 10% (chosen)**. With the inset, the header height
   doesn't change, and on hover the label slides over the wordmark on a
   solid background.

Inside the archive, three behaviours were considered: switch back,
stay the same, or hide the cabinet. **Switch back was chosen**: the
cabinet sits open and takes you home.

The archive's newspaper look had three variants, each prototyped in
light and dark:

- **A. Newsprint:** grey paper and fine grain only.
- **B. Crumpled:** grain plus soft crushed-paper creases. **Chosen.**
- **C. Folded broadsheet:** fold lines, darkened edges and ink spread.
  The folds stay fixed on screen and cut through the text as the page
  scrolls.

## Decided design

### Content

- `src/content.config.ts`: add `archived: z.boolean().optional().default(false)`.
- `src/types/content.ts`: add `archived?: boolean` to `PostFrontmatter`.
- Visibility rules, with drafts excluded everywhere:
  - home page `/` and `/posts/[slug]`: `!draft && !archived`
  - `/archive` and `/archive/[slug]`: `!draft && archived`
- Post ids are unique across the whole collection, so a slug can't
  exist under both `/posts/` and `/archive/`.

### Routes

- `src/pages/archive/index.astro`: the same structure as the home page
  (shrinking masthead and `PostList`), listing archived posts newest
  first by `pubDate`. That date is the original publication date, so
  revived posts keep their real age.
- `src/pages/archive/[slug].astro`: the same as `posts/[slug].astro`
  (`PostLayout`, `PostImage` override), built only for archived posts.
- `PostList.astro` gets a `basePath` prop, default `/posts`, so the
  same list links to `/archive/{id}` on the archive page.

### The cabinet control (`ArchiveToggle.astro`)

- Rendered in `BaseLayout.astro` next to `ThemeToggle`, so it's on
  every page, but only when at least one archived, non-draft post exists
  at build time. With no archived posts, the archive stays hidden.
- Placed `position: fixed; top: 1.5rem; left: 1.5rem; z-index: 100`. Its
  icon box is 2rem, matching the ●'s position on the other side.
- Mode comes from `Astro.url.pathname`: anything under `/archive` is
  **archive mode**, everything else is **present mode**.
- Icon: an inline SVG of a three-drawer front-view filing cabinet,
  stroked in `currentColor` (`--color-text`). Filled shapes use
  `style="fill: var(--color-bg)"`, because a CSS variable doesn't work
  in an SVG `fill` attribute. The approved drawing is in the prototype
  (see "Reference").
- **Present mode:** links to `/archive`, accessible name "from the
  archives". On hover or `:focus-visible`, the top drawer scales up
  (about 1.28, pivoting on its own centre) as if pulled toward you, a
  folder tab rises out of it, and "from the archives" slides out of
  the cabinet's right side. The label sits in a clipping wrapper whose
  `max-width` animates from 0, while the label itself moves from
  `translateX(-100%)` to 0 and fades in.
- **Archive mode:** links to `/`, accessible name "back to the
  present". At rest, the cabinet shows the open state (drawer pulled
  out, tab up). On hover or focus, the drawer closes (the reverse
  animation) and "back to the present" slides out.
- Timing: about 380ms with the site's glide easing,
  `cubic-bezier(0.2, 0.7, 0.2, 1)`.
- Hover effects sit behind `@media (hover: hover)`. Touch screens only
  ever see the icon, and a tap navigates.
- `prefers-reduced-motion: reduce`: no transitions. The states still
  change, just without animating.
- Label text uses the body font at 0.875rem, lowercase, in
  `--color-text`.

### Newspaper paper (archive mode only)

- `BaseLayout.astro` sets `data-view="archive"` on `<html>` for any path
  under `/archive`. All the paper styling hangs off that attribute, so
  the main site is untouched.
- Colour overrides in `global.css`, under `[data-view='archive']`:

  | Variable | Light (`data-theme='light'`) | Dark (`data-theme='dark'`) |
  |---|---|---|
  | `--color-bg` | `#e4e4e0` | `#1b1b1a` |
  | `--color-text` | `#1b1b1a` | `#e4e2dc` |
  | `--color-muted` | `#5c5c59` | `#9b9993` |
  | `--color-border` | `#c1c1bc` | `#353533` |

- Two texture layers, rendered only in archive mode. Each is a
  `position: fixed; inset: 0; pointer-events: none` element marked
  `aria-hidden`, at `z-index: 90`. That puts it above the masthead (10)
  but below the cabinet and the ● toggle (100), so the paper covers the
  header and content but never blocks a click. Each layer sits directly
  under `<body>` with its own `mix-blend-mode`. Blend modes don't reach
  through a fixed parent, which isolates them (the first prototype
  round hit this).
  - **Grain:** a seamless 220px greyscale noise tile, repeated, with
    `mix-blend-mode: overlay`. Opacity is 0.28 in light mode and 0.24
    in dark.
  - **Creases:** a seamless 900px crumpled-paper shading sheet,
    repeated.
    - Light mode uses a bright version of the sheet (light from 62°
      elevation, so flat paper is about 0.87) with
      `mix-blend-mode: multiply` at opacity 0.5.
    - Dark mode uses a mid-grey version (light from 30°, so flat paper
      is 0.5) with `mix-blend-mode: soft-light` at opacity 0.7.
- **The textures ship as pre-rendered image files** in
  `public/textures/`, so the browser never generates them. In the
  prototype, generating them as SVG filters took about 12 seconds on
  first paint on this machine.
  - A script in `scripts/` renders the source SVGs (see "Reference")
    to greyscale PNG or WebP. Use `stitchTiles="stitch"` so the tiles
    repeat without seams.
  - The outputs are committed, the way the favicons are, and they only
    load on archive pages.
- Theme switching keeps the existing colour transitions. The textures
  don't animate.

### Narrow screens: the wordmark inset

Measured on the real header, the top-left cabinet overlaps the
wordmark at 320–600px and at about 1024px. At 768px only the expanded
label overlaps. From 1280px up everything is clear. Post and about
pages use the same masthead and hit the same overlap.

- Below the breakpoint (about 75rem / 1200px, confirmed by
  measurement), `ShrinkingTitle.astro`:
  - adds about 4.5rem of left padding to `.masthead-column`
  - reduces `--wordmark-fit` to match, about `calc((100vw - 9.5rem) / 7)`
  - drops the ≥60rem negative "hanging {un}" margin
- The scroll script already sizes the wordmark with
  `min(..., var(--wordmark-fit))`, so the inset carries through the
  shrink-on-scroll and the fold on post pages.
- In that range the hover label gets a solid `--color-bg` background
  and may cover the start of the wordmark while you hover. Phones and
  tablets don't hover, so they never see this.

### Tests and requirements

- Add `REQUIREMENTS.md` at the repo root with the checklist below.
- Add `@playwright/test` as a dev dependency, plus
  `playwright.config.ts` and specs in `tests/`.
- Tests run against invented fixture posts in `tests/fixtures/posts/`:
  a current post, an archived post, an archived draft and a current
  draft.
  - `content.config.ts` reads its base from an environment variable,
    falling back to `./src/content/posts`.
  - Playwright's `webServer` starts `astro dev --force` on its own
    port, so it doesn't clash with the normal dev server. `--force`
    avoids the stale content-layer cache that `AGENTS.md` warns about.
- Update the "no test suite" lines in `CLAUDE.md` and `AGENTS.md`, and
  document the `archived` field in `AGENTS.md`'s schema table, routes
  and components. CI is unchanged.

## Requirements (for REQUIREMENTS.md)

1. A post with `archived: true` doesn't appear on the home page.
2. `/archive` lists archived, non-draft posts newest first, styled like
   the home list. Each entry links to `/archive/{slug}`.
3. An archived post renders at `/archive/{slug}`. `/posts/{slug}`
   returns 404 for it, and `/archive/{slug}` returns 404 for a current
   post.
4. Drafts appear nowhere, archived or not.
5. The cabinet shows top-left on every page, lined up with the ●
   toggle.
6. Outside the archive, hovering or focusing the cabinet opens the
   drawer and slides out "from the archives". Clicking goes to
   `/archive`.
7. Inside the archive, the cabinet sits open. Hovering or focusing
   closes it and slides out "back to the present". Clicking goes to `/`.
8. On touch screens only the icon shows, a tap navigates, and the
   accessible name is always present.
9. With reduced motion, the states change without animating.
10. At rest, the cabinet never overlaps the wordmark at any width from
    320px up, on the home, archive or post pages, at the top or after
    scrolling.
11. Light and dark themes both render the cabinet and label correctly.
12. No console errors or warnings. The layout is correct at 375px and
    1440px.
13. Archive pages use the grey paper colours, with grain and crease
    textures, in both themes. The home page, `/posts/*` and `/about`
    keep the original white and black paper and load no texture files.
14. The textures never block clicks or hover on anything beneath them,
    and they come from static image files, not filters generated in the
    browser.
15. On archive paper, body and muted text meet WCAG AA contrast (4.5:1)
    in both themes.
16. If the content has no archived (non-draft) posts at build time, the
    archive is hidden: no cabinet on any page. `/archive` still builds,
    with its heading and an empty list, but nothing links to it.

## Left to the builder

- The exact inset breakpoint and padding, confirmed by measuring at
  320, 375, 768, 1024, 1199, 1200, 1280 and 1440px.
- Fine-tuning the SVG drawing and timing, keeping the approved look.
- How the post filtering is shared, for example a small helper that
  replaces the four inline filters.
- The texture generation tool, the file format and the final opacities,
  matching the approved prototype. My call: render with Playwright,
  which is already a dev dependency for the tests, so the result
  matches Chrome's look in the prototype. Keep each file small, around
  100KB or less.
- The archive page's heading (my call: a "from the archives" heading
  above the list, styled like the page `h1` in `PageLayout`), and the
  `<title>` ("from the archives — unstructured").

## Reference: the approved cabinet

This is from the throwaway prototype (front view, inset layout). The
drawing and present-mode motion are approved. The class names are the
prototype's own.

```html
<svg class="cabinet" viewBox="0 0 32 32" fill="none" stroke="currentColor"
     stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="7" y="6" width="18" height="22" rx="1.5"/>
  <path d="M7 13.5H25M7 21H25"/>
  <path d="M14 17.25H18M14 24.75H18"/>
  <g class="drawer-top">
    <path class="folder-tab" d="M10 6.5V3.5H15L16.5 5H22V6.5"/>
    <rect x="7" y="6" width="18" height="7.5" rx="1.5" style="fill: var(--color-bg)"/>
    <path d="M14 9.75H18"/>
  </g>
</svg>
<span class="archive-label-clip"><span class="archive-label">from the archives</span></span>
```

```css
.cabinet { width: 2rem; height: 2rem; overflow: visible; }
.cabinet * { transition: transform 380ms var(--glide-easing), opacity 380ms var(--glide-easing); }
.drawer-top { transform-box: fill-box; transform-origin: center; }
.folder-tab { opacity: 0; transform: translateY(3px); }
.archive-label-clip { display: inline-block; overflow: hidden; max-width: 0; transition: max-width 380ms var(--glide-easing); }
.archive-label { display: inline-block; padding-left: 0.4rem; white-space: nowrap;
  transform: translateX(-100%); opacity: 0;
  transition: transform 380ms var(--glide-easing), opacity 228ms var(--glide-easing); }
/* open state, present mode on hover / :focus-visible */
.drawer-top { transform: scale(1.28) translateY(-1px); }
.folder-tab { opacity: 1; transform: translateY(0); }
.archive-label-clip { max-width: 10rem; }
.archive-label { transform: translateX(0); opacity: 1; }
```

In archive mode the open state is the resting state, and hover or
focus returns to the closed values.

The test content environment variable is `POSTS_DIR` (my call).

## Reference: paper texture sources

These are the SVGs the prototype used, to be rendered into
`public/textures/` by the generation script. Add `stitchTiles="stitch"`
to both turbulence filters when rendering the final tiles.

```html
<!-- grain tile, 220×220 -->
<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220">
  <filter id="grain">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <rect width="100%" height="100%" filter="url(#grain)"/>
</svg>

<!-- crease sheet, 900×900: elevation 62 for light mode, 30 for dark mode -->
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900">
  <filter id="crumple">
    <feTurbulence type="turbulence" baseFrequency="0.0065" numOctaves="4" seed="11"/>
    <feDiffuseLighting lighting-color="#ffffff" surfaceScale="2.4" diffuseConstant="1.1">
      <feDistantLight azimuth="225" elevation="62"/>
    </feDiffuseLighting>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <rect width="100%" height="100%" filter="url(#crumple)"/>
</svg>
```

The dark-mode sheet uses `diffuseConstant="1"` and `elevation="30"`.
