# Visual direction

**Settled by Lenny on 19 December.** Follow it for every screen, slide, video frame and document.
Cold, white, calm, premium. A lot of empty space, nothing decorative. See it: open [`board.html`](board.html) in a browser.

## Name

The product is **coldflow.ai**: always lowercase, always with `.ai`. The customer is Brévane.
The name is not our web address: we do not own that domain. Never link to it; the live link is the deployed URL.

## Logo

Six arrows point at an empty centre and form a snowflake: everything that happens in the field reaches the same place.

| Need | Use |
|---|---|
| In the app | `<Logo />` from `components/Logo.tsx`, with `tone="white"` on a dark background |
| On white, Snow or Frost | `public/brand/logo.svg` |
| On Ink | `public/brand/logo-white.svg` |
| Snowflake alone | `public/brand/mark.svg`, `mark-white.svg`, `mark-glacier.svg` |
| App icon, or any size under 32 px | `public/brand/icon.svg` |
| Slides and video | the `.png` files next to them, transparent, and `cover.png` (1920 px wide) |

- Keep a margin of half a snowflake around the logo.
- Never retype the name next to the snowflake, redraw, stretch, tilt, recolour or add a shadow.
- One exception: a giant white snowflake, cropped and softly shadowed, as a background. Once per page at most.
- Opening animation: the six arrows slide towards the centre in about one second, then the name appears. Shown in `board.html`.

Never edit these files by hand: `scripts/build_brand_assets.py` draws them, with `app/icon.svg`, `app/apple-icon.png` and `app/opengraph-image.png`.

## Colours

Tokens live in `app/globals.css`. Use the Tailwind class, never a hex value in a component.

| Name | Value | Class | Use |
|---|---|---|---|
| White | `#FFFFFF` | `page` | Background of every page, most of the screen |
| Snow | `#F3F7F9` | `surface` | Cards and secondary areas |
| Frost | `#DCE8EE` | `line` | Thin lines, large calm areas |
| Slate | `#53636C` | `muted` | Secondary text, field borders |
| Ink | `#0B1418` | `ink` | Text, and the one primary button, with `on-ink` text |
| Glacier | `#0A66C2` | `accent` | What is live or selected, links, focus. With `on-accent` text |
| Alert | `#C0341D` | `alert` | Money lost and errors, nothing else |

Every text colour reaches at least 4.5:1 on White and Snow. No green for success: say it in words, in Ink.
Never rely on colour alone.

## Type

**Geist** (SIL Open Font License), kept in `public/brand/geist.woff2` and loaded in `app/layout.tsx`. Two weights only: 500 (`font-medium`) with `tracking-tight` for headings and amounts, 400 for the rest.
Body text is at least 16 px. Sentence case, no all-caps labels.

## Layout and components

- One primary button per screen: Ink, full width on a phone, at least 56 px high on technician screens.
- Separate with space first, then a Frost line. Shadows only on what floats above the page.
- Corners: `rounded-card` (12 px) on cards and buttons.
- Icons: thin rounded strokes, like the snowflake. Always with a word next to them.
- Motion: 150 to 300 ms, short distances, off when the device asks for reduced motion.

## We refuse

Gradients other than white to Frost, neon, glass effects, falling snow, emojis, dark mode, widget grids.
