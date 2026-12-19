# Visual direction

**Settled by Lenny on 19 December, made bolder at 13:00, rebuilt from a blank page at 14:30.** Follow it for every screen, slide, video frame and document.
**The last word on layout and colour is [the final look brief](../work-packages/final-look.md)**: one isometric world, a page that is not white, colour only as a message. Where this page and the brief differ, the brief wins.
A cold, white, calm world, lit from inside by a soft coral, yellow and green light. Generous, deep, alive: the jury should want to touch it.
The first version was judged too plain. **Start from the images in [`references/`](references/README.md)**, number 1 above all.

The name and the logo do not change: see them in [`board.html`](board.html). Its colours and screens still show the first version: the app itself is now the reference.
Everything below exists in `app/globals.css` and `components/ui/`.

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
| Lost | `#C0341D` on `#FDE8E4` | `lost`, `lost-soft` | Money or a trip lost, anything urgent, an error |
| Waiting | `#8A5300` on `#FFF0D1` | `wait`, `wait-soft` | Waiting for a part, a decision or a signature; unsure |
| Kept | `#0E6B3B` on `#DDF7E2` | `kept`, `kept-soft` | Billed, ready, covered, done |
| Now | `#0A66C2` on `#E1EFFC` | `live`, `live-soft` | The route, the current stop, where to go, what is selected |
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

## The kit

Build every screen from `components/ui/`, never from loose classes.

| Need | Use |
|---|---|
| The one main action | `<Button>`: a black pill. `look="secondary"` is a glass pill, `look="quiet"` a text button |
| A white card with depth, and pale blocks inside it | `<Card>`, `<Block>` |
| A panel floating over a map or the light | `<Glass>`, or the `glass` and `glass-thin` classes |
| The light, as atmosphere or as a level from lost to kept | `<Light level>`, `<Level value>`: `level` goes from 0, coral, to 1, green |
| A very large figure with its quiet label | `<Figure>`, or the `figure` class |
| The snowflake alive: loader, entrance, assistant | `<Snowflake gather turn lit>` |
| An icon next to a word | `<Icon name>` |
| What is unsure or not there | the `hatch` and `dots` classes |
| A state in a word, with its colour and icon | `<Tag tone icon>` |
| An icon tile at the start of a line | `<IconBadge name tone size>` |

**Sound.** Every button, link and switch clicks by itself: `components/ui/Sounds.tsx` listens once for the whole app, and `lib/sound.ts` draws each sound in the browser, with no audio file.
A control picks another sound with `data-sound="press | toggle | open | success | none"`; an element with `data-sound-on-show` plays when it appears. Use `play("success")` only when something is really saved.
The switch in the header turns them off, and the choice stays on the device. Never a sound over the assistant's voice or while the microphone records.

**Old devices.** `app/layout.tsx` adds the class `lite` on a device with little memory or few cores, or one that asks for less transparency: glass turns plain white and the light stops drifting.
Never animate a blur, and keep glass for small floating panels.

**Machines in 3D.** `components/machine/` draws one model per machine type from simple shapes: smooth white volumes, frost shading, a thin ink contour.
`models.ts` holds the twelve types of the equipment list; each model names four anchors where the page pins a fact. A type without a model shows its facts as plain blocks, never a wrong machine.

## We refuse

Purple or pink gradients, neon, hard-edged gradients, falling snow, emojis, dark mode, widget grids, two equal boxes side by side, white on white, a figure alone in a corner, pale grey text, a colour that carries no message, decoration that says nothing.
