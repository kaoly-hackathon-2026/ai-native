# Visual direction

**Settled by Lenny on 19 December, made bolder at 13:00.** Follow it for every screen, slide, video frame and document.
A cold, white, calm world, lit from inside by a soft coral, yellow and green light. Generous, deep, alive: the jury should want to touch it.
The first version was judged too plain. **Start from the images in [`references/`](references/README.md)**, number 1 above all.

The name and the logo do not change: see them in [`board.html`](board.html). Its colours and screens show the first version until [package O](../work-packages/o-new-look.md) updates them.
The new classes below exist once package O is merged.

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
| Glow coral | `#FCA49E` | `glow-low` | Start of the light: money lost, trip wasted |
| Glow yellow | `#FBCF73` | `glow-mid` | Middle of the light: in progress |
| Glow green | `#AFFDB5` | `glow-high` | End of the light: billed, grouped, done |

**The light has a meaning**: coral is what Brévane loses, green is what coldflow.ai keeps. Always blurred, always from one to the other, never three flat blocks side by side.
Use it large and rarely: one lit area per screen, the rest stays white. The glow colours never carry text; text on top of them is Ink.

Every text colour reaches at least 4.5:1 on White and Snow. Success is also said in words, in Ink.
Never rely on colour alone.

## Type

**Geist** (SIL Open Font License), kept in `public/brand/geist.woff2` and loaded in `app/layout.tsx`. Two weights only: 500 (`font-medium`) with `tracking-tight` for headings and amounts, 400 for the rest.
Body text is at least 16 px. Sentence case, no all-caps labels.

## Layout and components

- One primary button per screen: Ink, full width on a phone, at least 56 px high on technician screens.
- Separate with space first, then a Frost line. Shadows are wide and soft, only on what floats above the page.
- Panels that float over a map or a light may be translucent with a blur and a thin white edge, as long as their text keeps 4.5:1.
- Corners: very round. `rounded-card` (28 px) on cards, full pills for buttons, 16 px on blocks inside a card.
- Icons: thin rounded strokes, like the snowflake. Always with a word next to them.
- Motion: 150 to 300 ms for controls. The demo, the loader and the three crafted moments of package H may be longer. All of it stops when the device asks for reduced motion.

## We refuse

Purple or pink gradients, neon, hard-edged gradients, falling snow, emojis, dark mode, widget grids, pale grey text, decoration that says nothing.
