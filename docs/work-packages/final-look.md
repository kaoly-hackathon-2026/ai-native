# The final look: shared brief

**Read this in full before your package. It is the last pass on the interface, and the first thing the jury sees and tries.**
Decided by Lenny on 19 December at 14:30. It replaces the layouts of packages O, P, Q and H. Their honesty rules still apply.

## Why we start again

The 13:50 redesign kept every screen's old skeleton and changed its skin. Lenny's verdict:

- The demo is **two square boxes side by side with figures in a corner**. Nobody understands what is compared.
- The van's route is a thin pale line: nothing to look at.
- **Everything is white on white.** A technician cannot find the one thing they need.
- Colours appear where they say nothing (one colour per technician), and are missing where they would help.

## Start from a blank page

- **Do not open the current screen to improve it.** Start from the person, what they must find in one second, and the composition written in your package. Then plug the data in.
- **Keep, untouched**: data, engine, API routes, events, tests, what each screen calculates and saves, the EN / FR texts' meaning, every figure.
- **Throw away freely**: layouts, wrappers, the order of blocks, components that only arrange things. Delete a file that is no longer used.
- If your result could be described as "the same screen, nicer", it is not done.

## The references, in words

The images are not in git, and a cloud session cannot open them. **If Lenny attached an image to your session, it is number 2: look at it first, it wins over these words.**

| # | What it shows | What we take |
|---|---|---|
| **2, the favourite for this pass** | A delivery-tracking screen. A pale city seen **from above at an angle, like a model on a table**: light blocks for buildings, soft shadows. **One thick coloured route** with arrows runs through it, a small van sits on it, a **name bubble** floats above the van. One white panel floats over the map with a large headline, three facts and a step line | The world of the whole product: an isometric model, a thick route, a van that reads at a glance, bubbles pinned to things, panels that float instead of boxes in a grid |
| 1 | White cards on a pale grey-blue page. A level bar filled with a blurred coral to yellow to green light. **One row lifted out of its list**, tilted, with a shadow. Small coloured icon tiles in front of each line. A tiny green or red square with an arrow next to a figure | Colour as a level from bad to good; icon tiles as landmarks; the lifted row for "this one, now" |
| 3 | A phone. **One big card for today's task** on a coloured, misty background (not white). Behind it, the edge of the next card peeks out. One black pill button. A week strip below | The technician's screen: one card in focus on a tinted page, the next one peeking |
| 4, 5 | A window resting on a coloured light, cards that overlap each other, thick white edges, pills | Depth from overlap, never from a grid |
| 6 | An assistant: one luminous shape in the centre, one sentence, three choices, a lot of air | The customer's call and the app's entrance |
| 7 | Very large thin figures with small quiet labels, hatched areas, a pale mint to blue-grey background | Marion's message |

Take the feeling and the craft. Never the layout, the brand or the content of an image.

## One world: Brévane's day as a model on a table

Every screen belongs to the same pale, cold, isometric world.

- **Seen from above at an angle**, like an architect's model: white volumes, frost-coloured sides, a thin Ink contour, soft shadows on the ground. The 3D machines of `components/machine/` already look like this: match them.
- **The route is the thread of the product.** A thick, round, Glacier-blue line: on the map in the demo and the office, as a vertical line linking the stops on the technician's phone, as the step line of a report. Wherever something moves from one place or one step to the next, draw it as this line.
- **Things float and overlap.** A bubble pinned to a van, a card standing above a building, a panel over the map, a row lifted out of its list. Never two equal boxes side by side, never a grid of tiles.
- **A figure sits on what it measures**, large and in the middle of the eye's path. Never alone in a corner.
- **The page is not white.** The background is Snow or a pale frost gradient, so white cards stand out; inside a card, the area that matters carries its meaning colour.

## Colour is a message

One colour, one message, the same on every screen. Tokens are in `app/globals.css`; `<Tag>` and `<IconBadge>` in `components/ui/Tag.tsx` use them.

| Message | Tone | Strong (text, icon, line) | Soft (area behind) | Examples |
|---|---|---|---|---|
| **Lost, or urgent** | `lost` | `text-lost` `#C0341D` | `bg-lost-soft` | Money never billed, a trip for nothing, an urgent breakdown, an error |
| **Waiting** | `wait` | `text-wait` `#8A5300` | `bg-wait-soft` | Waiting for a part, for a decision, for a signature; unsure, to confirm |
| **Kept, ready, done** | `kept` | `text-kept` `#0E6B3B` | `bg-kept-soft` | Billed, part ready, under warranty, covered by the contract, saved |
| **Now, and where to go** | `live` | `text-live` `#0A66C2` | `bg-live-soft` | The route, the current stop, the van, an address, what is selected, a link |
| The one main action | Ink | `bg-ink text-on-ink` | | One black pill per screen |
| Everything else | plain | `text-ink`, `text-muted` | `bg-surface`, `bg-page` | |

- **The test**: hide the colour. If the screen says the same thing, the colour was decoration: remove it. If someone must find this line in one second, it gets its tone **and an icon and a word**.
- Never colour by person, by branch or by type of visit: those are not messages. Never a colour alone: always with a word.
- Strong on soft, strong on white and Ink on soft all pass 4.5:1. Do not put a strong tone on another tone's soft.
- The blurred coral to green light (`<Light>`, `<Level>`) stays for one thing: showing a real value going from lost to kept. At most one per screen.

## Reading in one second

- Each kind of information has **its icon in a soft tile** (`<IconBadge>`) at the start of its line: time, address, machine, part, customer's words, contract. The same icon for the same thing on every screen.
- A state is a `<Tag>`: icon, one or two words, its tone. "Part ready", "Waiting for a part", "Urgent", "Billed".
- Three text sizes per screen at most: one large (the name, the amount), one for reading (18 px on a phone), one small for labels (never under 14 px, never pale grey).
- One main action per screen, at the bottom on a phone, always visible.
- No raw code on screen (`part_needed`, `P1`, `411LY1682`, `null`): human words.

## The shared base is frozen

`app/globals.css`, `components/ui/`, `lib/types.ts` and `components/Logo.tsx` belong to nobody during this pass: **four sessions run at once, so do not edit them.**
Something missing goes in your own folder; say so in your pull request.

New in the base for this pass:

| Need | Use |
|---|---|
| A state in a word, with its colour and icon | `<Tag tone="lost \| wait \| kept \| live \| plain" icon="…">` |
| An icon tile at the start of a line | `<IconBadge name="…" tone="…" size="sm \| md \| lg">` |
| Meaning colours in classes | `text-lost`, `bg-lost-soft`, `border-wait`, `stroke-kept`, `fill-live`… |
| More icons | `alert`, `euro`, `user`, `route`, `depot`, `pen`, `chat`, `bell`, `cold`, `send`, `list`, `map`, `info`, `plus`, `down`, `hourglass`, `receipt` |

Everything else of the kit is described in [`docs/moodboard/README.md`](../moodboard/README.md): buttons, cards, glass, the light, the snowflake, sounds, the `lite` mode for old devices.

## What never changes

- **Figures**: only from the data and the code, never typed in a component. Those we may quote are in [`docs/key-figures.md`](../key-figures.md).
- **Honesty**: every "real data, approximate positions, calculated by our engine, nothing is sent" line now on a screen stays on it, readable.
- No timer, score or ranking of a technician. No kilometre, minute or fuel saved.
- EN / FR on technician and customer pages, through `useLanguage()`. A text field wherever there is a microphone.
- Keyboard, focus ring, screen-reader names, reduced motion, the `lite` class. Sounds as they are.
- A failed AI answer is visible and recoverable.

## How to work

1. Your own folder and branch: `git worktree add ../ai-native-<name> -b <branch> origin/main`, then `npm ci`.
2. Touch only the folders named at the top of your package.
3. **Look at your own work.** Build, run `npx next start`, and take screenshots with Playwright (already installed, `require("playwright")`, no install) at **1440×900, 1020×800, 768×1024 and 390×844**.
   Open each image and judge it against this brief and your package's "Done when", as a designer would. Fix, and shoot again. At least two rounds.
4. In a cloud session the map tile host is blocked. The new isometric scene needs no tiles; nothing else should.
5. Without a Mistral key, mock the model's answer **in the browser test only**, never in the app.
6. `npm run check` green, then a pull request. Its description holds your screenshots' list and what you could not check.
   Commits and pull requests carry only the author's identity: no co-author, no tool signature.
7. **Merge as soon as a screen is better than the one online**, one pull request per package. Then add one line to the journal in `ORCHESTRATION.md`: who, tool, what, how it was checked.

## Who does what, and what runs at the same time

Four sessions, one per account, **all four at the same time**. Inside a session, packages run in the order given.

| Account | Packages, in order | Screens | Folders |
|---|---|---|---|
| **1** | [R The city](r-city.md), then [S The demo](s-demo.md) | `/` | `components/scene/`, `components/demo/`, `components/replay/`, `lib/replay/`, `app/page.tsx`, `tests/replay/` |
| **2** | [T My next stop](t-next-stop.md), then [U The report](u-report.md) | `/route/…`, `/m/…` | `components/technician/`, `app/route/`, `app/m/`, `tests/technician/` |
| **3** | [V Marion's message](v-monday.md), then [W The office](w-office.md), then [X Live activity](x-activity.md) | `/monday`, `/office`, `/activity` | `app/monday/`, `app/office/`, `app/activity/`, `components/activity/` |
| **4** | [Y The app's entrance](y-entrance.md), then [Z The call, the proof, the labels](z-call-proof.md) | `/app`, `/call`, `/proof`, `/labels` | `app/app/`, `components/Doors.tsx`, `components/Entrance.tsx`, `app/loading.tsx`, `app/call/`, `app/proof/`, `components/proof/`, `app/labels/` |

**One dependency only**: X draws its map with the scene of R. Account 3 does V and W first; by then R is merged. If it is not, X keeps the current map and redoes everything around it.

**If time runs out**, cut in this order: Z's labels, W's phone layout polish, X's scene (keep the current map), S's Paris moment.
**Never cut**: R and S's compressor story, T, V.
