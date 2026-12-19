# Y · The app's entrance

**Folders**: `app/app/`, `components/Doors.tsx`, `components/Entrance.tsx`, `components/entrance/` (new), `app/loading.tsx`
**Branch**: `feat/entrance` · **Account 4, first** · **Needs**: nothing · **Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

Where the jury lands after the demo, and the address we may hand them directly. In five seconds they must know **who uses coldflow.ai, and which seat to take first**.

## What goes away

A title and **four identical white cards in a row**: the widget grid we refuse. **Write the page and `Doors.tsx` again from an empty file.**
Keep: the four destinations and their real hints (read from the data in `app/app/page.tsx`), the `ready` switch per door, the link to `/proof`, the label link to `/labels`, the transition and `<OpenTheApp>` of `Entrance.tsx`, the snowflake loader.

## The idea: Brévane on a table

The same isometric world as the demo, as **one small illustrated scene with four places in it**. Each place is a person and a way in.

Drawn in **SVG** with the isometric projection of the brief (no WebGL here: the page must be instant on any phone). White volumes, frost sides, a thin Ink contour, soft shadows on a Snow ground, like the 3D machines and the demo's city.
One thick `live`-blue route runs across the ground and **links the four places in the order of a repair's life**:

| # | Place, as a small isometric object | Who | Goes to | Its bubble |
|---|---|---|---|---|
| 1 | A restaurant front with an awning, a phone ringing above it | Customer | `/call` | "Call Brévane" · "Get your real time slot, or report a breakdown." |
| 2 | **The van**, on the route, larger than the rest | Technician | `/route/E097` | "My next stop" · the real next stop from the data ("13:30 · Grand Hôtel des Voyageurs Sud 49") · **`<Tag tone="live">Start here</Tag>`** |
| 3 | An office building with a screen on its wall | Office | `/activity` | "Today, live" · "51 visits planned today, in Paris and Lyon" (from the data) |
| 4 | A desk with an open letter, the snowflake on it | Accounts and collections | `/office` | "Invoices and reminders" · the overdue amount never chased, from `followUps()` |

- Each place has a **bubble pinned above it** by a thin stem: who (small, `muted`), the title (large, medium), one line, an arrow. White, round, shadowed. The technician's is larger and carries the only colour.
- **The whole place and its bubble are one link.** Hover or focus lifts the object a few pixels, thickens the route under it and turns its bubble's arrow blue. `data-sound="open"`.
- Small white chevrons slide along the route, from the customer to Marion: the product in one line. They stop with reduced motion.
- The four objects sit on the scene's diagonal, so nothing lines up in a row or a grid.

**Above the scene**: the logo and "Watch the demo" in the header, then one title, **"Who are you today?"**, and one sentence: "Four people at Brévane open coldflow.ai every day. Take a seat: no login."
**Under the scene**: one round glass row, "Scan a machine label with your phone, like a customer would", to `/labels`; and the text link "How we check our numbers", to `/proof`.

**On a phone**: the scene cannot hold four bubbles. Show **the route as a vertical blue line down the left**, and the four places as four rows hanging from it, each with its small isometric object (72 px), who, title and line. The technician's row is first in reading weight (larger, with the tag). The order stays the repair's life.

## The arrival

- Keep the transition from the demo: the six arrows gather into the snowflake, then the page appears, at most 1.2 s, once, and a simple fade with reduced motion. After it, the keyboard focus is on the title.
- On arrival the four objects **settle one after the other** along the route (60 ms apart), then stay still.
- `app/loading.tsx`: the snowflake turning, nothing else; nothing at all under 300 ms.

## Rules

- A door whose page is not ready is not drawn. Never a dead object.
- The hints are real lines from the data, never a made-up preview.
- The scene is decoration for a screen reader: the four links are a real `nav` list with their full text.
- One colour message on this page: blue, "start here, this way".

## Done when

- [ ] A stranger points at the van within three seconds and can name the four people
- [ ] Nothing on the page forms a row of equal boxes
- [ ] Every link works with the keyboard and announces who, what and where it goes
- [ ] First image in under one second on a phone; checked at the four sizes; `npm run check` green; one journal line in `ORCHESTRATION.md`
