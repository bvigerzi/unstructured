# Requirements

Run the automated checks with `yarn test`. Each requirement below has a Playwright test in `tests/`.

## From the archives

- [x] 1. A post with `archived: true` doesn't appear on the home page.
- [x] 2. `/archives` lists archived, non-draft posts newest first, styled like the home list. Each entry links to `/archives/{slug}`.
- [x] 3. An archived post renders at `/archives/{slug}`. `/posts/{slug}` returns 404 for it, and `/archives/{slug}` returns 404 for a current post.
- [x] 4. Drafts appear nowhere, archived or not.
- [x] 5. The cabinet shows top-left on every page, lined up with the ● toggle.
- [x] 6. Outside the archive, hovering or focusing the cabinet opens the drawer and slides out "... from the archives". Clicking goes to `/archives`.
- [x] 7. Inside the archive, the cabinet sits open. Hovering or focusing closes it and slides out "... back to the present". Clicking goes to `/`.
- [x] 8. On touch screens only the icon shows, a tap navigates, and the accessible name is always present. The accessible name leaves out the "..." shown in the hover label, so screen readers do not read it aloud.
- [x] 9. With reduced motion, the states change without animating.
- [x] 10. At rest, the cabinet never overlaps the wordmark at any width from 320px up, on the home, archive or post pages, at the top or after scrolling.
- [x] 11. Light and dark themes both render the cabinet and label correctly.
- [x] 12. No console errors or warnings. The layout is correct at 375px and 1440px.
- [x] 13. Archive pages use the grey paper colours, with grain and crease textures, in both themes. The home page, `/posts/*` and `/about` keep the original white and black paper and load no texture files.
- [x] 14. The textures never block clicks or hover on anything beneath them, and they come from static image files, not filters generated in the browser.
- [x] 15. On archive paper, body and muted text meet WCAG AA contrast (4.5:1) in both themes.
- [x] 16. If the content has no archived (non-draft) posts at build time, the archive is hidden: no cabinet on any page. `/archives` still builds, with its heading and an empty list, but nothing links to it.
- [x] 36. Tapping the cabinet on a touch screen swings the drawer to its other state (open on the way to `/archives`, closed on the way back) without delaying navigation. If the next page arrives mid-swing, the swing continues there from the same point. If the drawer had already finished moving, by tap or by hover, it doesn't move again on arrival.
- [x] 37. The cabinet remembers, per tab, whether its drawer was last open or closed. Arriving at a page that needs the other state plays the swing from the start, however you got there: typing the address, following the wordmark or another link, or going back or forward. Moving between pages with the same state, or opening a page in a new tab, plays nothing. The drawer never flashes its final state before swinging.

## Content schema

- [x] 17. The build fails on any frontmatter field the schema doesn't know (for example `archive: true` instead of `archived: true`), naming the post and the field.

## Layout

- [x] 18. On the home page the first post title sits close under the wordmark: at most 72px on phones (375px, 412px), 80px on a portrait iPad Pro 13, and 112–120px on desktops.

## Test isolation

- [x] 19. Playwright tests only use simulated posts from `tests/fixtures/`, never the real content. A test build with `POSTS_DIR` unset or pointing outside `tests/fixtures/` fails, and CI runs the tests without checking out the content repo.

## Wordmark

- [x] 25. The "unstructured" wordmark is the same size on the home page as on post, archived-post and about pages, at every width, both at the top of the page and once the header has shrunk on scroll.
- [x] 26. Once the header has shrunk on scroll, the wordmark (and the folded "{un}" on post pages) is at least as tall as the archive cabinet at every width from 375px up.
- [x] 27. Once the header has shrunk on a post page, the folded "{un}" unfolds only while the pointer is over "{un}" or over the space the full word unfolds into. Crossing the rest of the header bar on the way to the cabinet or theme toggle leaves it folded.

## Code

- [x] 28. Code blocks are set in Martian Mono v1.1, and coding ligatures such as `=>` and `!==` render as ligatures.
- [x] 29. Inline code is set in the same font as code blocks, with ligatures off.
- [x] 30. Box-drawing characters (`├── └──`) in code blocks come from the code font, not a fallback font.
- [x] 31. The wordmark keeps today's Martian Mono file, unchanged braces included. The code font is never preloaded, and a page without code never downloads it.
- [x] 34. Long lines in code blocks wrap to fit the block, so no block scrolls sideways at phone or desktop widths. Indentation is kept, strings with no spaces also wrap, and wrapping adds no line breaks to the text.
- [x] 35. Inline code and quotes wrap inside the text column at phone and desktop widths, including long strings with no spaces, so they never make the page scroll sideways.

## Links

- [x] 32. Links in the body of a post are underlined at rest, in the text colour, on current and archived posts and in both themes. Hovering or focusing thickens the underline.
- [x] 33. The wordmark, navigation, post titles in the lists and link preview card titles are not underlined at rest.
