# {un}structured wordmark

The site title changed from an italic Playfair "unstructured" to a
glitch-styled "{un}structured". "{un}" is the unstructured part, and
"structured" is the ordered part. This note records how the design was
chosen, so later changes don't undo decisions that were made on purpose.

## What it is

- "structured" is set in Bodoni Moda 600, with the optical size pinned
  to the text cut (opsz 11).
- "{un}" and one "undecoded" letter are set in Martian Mono 500 at
  87.5% width. They use the text colour, sized so their x-height matches
  the serif.
- On load, the letters scramble through data characters and resolve left
  to right. A block cursor rides the decode front, then glides back to
  park on a random letter. Hovering replays it with a new letter.
- On wide screens, "{un}" hangs in the left margin like a line-number
  gutter, so "structured" lines up with the content column. On narrow
  screens it sits inline.
- When archived posts exist, the filing cabinet sits top-left. From
  1000px (62.5rem) "{un}" hangs as far into the margin as the cabinet
  allows, at the wordmark's usual size, so "structured" lands a little
  right of the column until about 1280px, where it hangs fully again.
  Below 1000px the whole wordmark sits to the right of the cabinet.
- Post and about pages use the same fixed header, starting smaller.
  Once it has shrunk into a bar, "structured" folds away and leaves
  "{un}█". Hovering the bar or scrolling back to the top unfolds it.
- The favicon is "{u}" in the same Martian Mono, converted to outlines,
  because browsers can't load web fonts inside a favicon.

## Iterations

### Round 1: three directions

| Variant | Idea | Outcome |
|---|---|---|
| A: Slip | Heavy expanded grotesk (Anybody), torn by two horizontal shears, like the Glitch Mob logo | Not chosen |
| B: Scan | CRT scanline font (Workbench), with "{un}" bleeding out of sync | Not chosen |
| C: Decode | Didone word, "{un}" in a mono gutter, one letter left undecoded | **Chosen** |

### Round 2: sturdier serif

Bodoni Moda at display size picked its high-contrast display cut. Its
hairlines nearly vanished, so the letters looked broken into pieces.

- **C1:** the same Bodoni, pinned to its text optical size.
- **C2:** Gloock, the boldest option.
- **C3:** Source Serif 4, the sturdiest option.

C1 and C3 were preferred.

Rejected in the specimen pass:
- Playfair: still thin.
- Prata: too light.
- DM Serif Display: too close to Gloock.
- Fraunces: too soft for a "data" feel.
- Young Serif: too retro.

### Round 3: drop the grey

The grey raw letter looked like a mistake, and the small grey "{un}"
looked amateur.

- Everything is now in the text colour.
- The mono is scaled to the serif's x-height (0.767 for Bodoni) and its
  weight is matched.
- "{un}" is full size with tightened tracking.

Two marker styles were tried on C1 and on C3: a block cursor and an
underscore caret. **The C1 block cursor won.**

### Round 4: the landing jump

The push-out while letters resolve was liked: scrambling letters are
narrower monospace, so the word widens as it decodes. But when the
cursor returned to its random letter, the right side of the word jumped
about 41px in one frame. The parked letter's width changed from serif to
monospace block at the same moment.

Three fixes were tried:
- **Land:** reserve the final layout upfront, with the cursor stopping
  on its letter. No movement, but no return trip.
- **Glide:** keep the return, and animate the width change.
- **Overlay:** use a floating cursor that inverts letters with a
  difference blend, so one colour works in light and dark themes. It
  sweeps, then glides back, over a pre-reserved slot.

### Final: overlay return and glide expansion

The final version combines Overlay's sweep-and-return with Glide's smooth
widening:
- As the cursor glides back (460ms), the parked letter's space opens at
  the same pace, so the right side slides outwards in step.
- No frame moves more than about 5px, and there's no jump when it
  settles.

**v2 fix:** in the first version, the parked letter visibly flickered
from serif to mono as the cursor landed. Now it resolves straight into
mono, because every scrambling letter is already mono. Its space stays at
the serif width until the return, so the push-out and glide are
unchanged.

### Article header

On posts, the wordmark used to be small and static, in the page's
top-left corner, and it read smaller than the article title. Three
versions were tried, all aligned to the reading column:

- **A: Prefix:** "{un}█" alone above the title. Hovering types out
  "structured". It scrolls away with the page.
- **B: Shrink:** the full wordmark starts large and shrinks into a slim
  bar.
- **C: Collapse:** like B, but once condensed it folds to "{un}█".
  **Chosen.**

Two cursor bugs were found and fixed along the way:
- After settling, the cursor kept its glide timing, so it trailed its
  letter while the header shrank.
- At small sizes the browser rounds the letter's baseline to whole
  pixels, which put the cursor slightly off. It is now re-measured
  whenever the wordmark changes size.

## Decisions to keep

- **Keep the optical size pinned near 11.** Automatic optical sizing
  brings back the hairline problem at large sizes.
- **No grey.** The mono parts use the text colour.
- **Keep the mono-scale value.** It comes from the two fonts' x-heights.
  Change it only if a font changes.
- **The cursor is one white block with a difference blend.** It needs no
  theme-specific colour.
- **Cursor position is measured with sub-pixel accuracy and stored in
  em**, and re-measured whenever the wordmark resizes, so it stays on its
  letter while the header shrinks on scroll.
- **Fold with `overflow: hidden`, not `clip-path`.** A clip path cuts the
  cursor off from the page behind it, so the difference blend can't
  invert anything and the cursor shows as a white box.
- **Reduced motion** skips the scramble and places the cursor straight
  away.
- **Accessibility:** the link is labelled "unstructured", and all the
  visual pieces are hidden from screen readers.

## Fonts and licences

| Font | Use | Source |
|---|---|---|
| Bodoni Moda | Wordmark and headings | Local variable woff2 |
| Martian Mono | "{un}", cursor letter and favicon | Local variable woff2 |
| DM Sans | Body text | Astro's Google provider |

- All three are SIL OFL 1.1.
- Bodoni Moda and Martian Mono are self-hosted because Astro's Google
  provider can't request their opsz and wdth axes. Their licence texts
  sit next to the font files in `src/assets/fonts/`.
- DM Sans is downloaded at build time.

## Known follow-ups

- At 16px the favicon is light and greyish. A heavier small-size version
  could help.
- `scripts/generate-favicons.sh` needs Inkscape. The current PNG and ICO
  files were rendered from a headless browser instead.
