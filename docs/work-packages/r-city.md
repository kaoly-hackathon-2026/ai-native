# R · The city, as a model on a table

**Folders**: `components/scene/` (new) · **Branch**: `feat/scene` · **Account 1, first** · **Needs**: nothing
**Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.
**Merge it as soon as it draws correctly**: [S](s-demo.md) and [X](x-activity.md) build on it.

One component, `<IsoScene>`, draws Brévane's day as an isometric model: ground, streets, customers, vans, one thick route. It replaces the MapLibre maps of the demo and of the office.
**No map tiles, no network**: everything is drawn from our own data, so it loads at once and looks the same everywhere.

## The picture to obtain

Lenny's reference 2: a pale city seen from above at an angle, one thick blue route, a van, a name bubble. Clean, professional, minimal, and pleasant to look at for a full minute.

- **Camera**: three.js `OrthographicCamera`, true isometric: looking down at about 35°, turned 45°. No perspective, so the scene reads like an illustration. North points to the upper right; never rotate during a film.
- **Ground**: one very large plane in Snow, no visible edge: it fades into the page colour on all four sides (a CSS mask on the canvas is enough). A fine dot grid on the ground, very pale, gives the scale as it slides.
- **Streets**: every road path we own, lying on the ground as a **white ribbon with a thin Frost edge**, round joins and caps, about 3 px wide at the widest view. Together they draw the real skeleton of Lyon or Paris. They are the quiet background.
- **The route, the hero**: the path of the followed van, as a **thick ribbon in `live` blue, 4 to 5 times wider than a street**, raised a little above the ground with a soft shadow under it, perfectly round joins.
  - The part already driven is solid. The part ahead is the same blue at about 35%, with **small white chevrons that slide forward** along it.
  - Its head, just in front of the van, is a brighter round cap.
  - Other vans' routes: same shape, half as wide, at 25%, no chevrons.
- **Customers**: each visit is a **puck**, a short white cylinder with a frost side and a thin Ink contour, standing on the ground with a soft round shadow. Its top carries its state, as a colour **and** a mark:
  `plain` white top; `live` blue top with a ring that pulses once per second (the visit happening now); `kept` green top with a check; `lost` coral top with a wide soft coral halo on the ground; `wait` amber top with a hollow centre.
  Pucks keep a constant size on screen at the wide view and grow a little as the camera comes closer.
- **A building for the customer in focus**: when a stop is `lifted`, a small white building rises from its puck (three storeys, a flat roof, an awning, a door: simple rounded boxes), with a soft shadow.
  Build it with the `Builder` of `components/machine/kit.ts`, so it has the same material and contour as the machines.
- **The depot**: one low, wide white warehouse per branch with the snowflake flat on its roof, where the vans park in rows before leaving.
- **Vans**: one model, redrawn: a white rounded body, a `live` blue band along the side, Ink windscreen and wheels, a thin Ink contour, a soft shadow. About 1.5 times the size of today's. It turns smoothly and never slides sideways.
  The followed van is 1.3 times larger and has a **bubble pinned above it**: an Ink pill with white text and a small tail, an HTML element placed each frame.
- **Place names**: the names of the towns with the most visits, flat, in `muted`, HTML placed each frame. Six at most, never under a bubble.
- **Light**: one soft sun from the upper left and a strong ambient light. Shadows are soft blobs or one soft shadow map: never hard, never black. No bloom, no post-processing.

Colours come from the CSS tokens at run time (`getComputedStyle`, as `components/replay/live-layer.ts` does today), never typed.

## The component

```ts
type Point = [lon: number, lat: number];
type Tone = "plain" | "live" | "kept" | "lost" | "wait";

interface SceneStop  { id: string; at: Point; tone: Tone; lifted?: boolean }
interface SceneVan   { id: string; at: Point; heading: number; label?: string; followed?: boolean; parked?: boolean }
interface SceneRoute { id: string; path: Point[]; done?: number /* 0 to 1 */; main?: boolean }
/** What moves: read every frame, so nothing re-renders in React. */
interface SceneFrame { stops?: Record<string, Tone>; vans: SceneVan[]; routes: SceneRoute[] }
type SceneView = { fit: Point[] } | { around: Point; closeness: number };

<IsoScene
  streets={Point[][]}            // the quiet background
  depot={Point}
  stops={SceneStop[]}
  places={{ name: string; at: Point }[]}
  view={SceneView}                // changing it glides the camera in about 1.2 s
  frame={() => SceneFrame}        // called on each drawn image; optional for a still scene
  onPick={(stopId: string) => void}
  onReady={() => void} onFail={() => void}
/>
```

Adjust names if the code asks for it, but keep this shape: static things as props, moving things through `frame`. A still scene (no `frame`) must work: X uses it that way.
Coordinates are converted once to metres around the scene's centre, as `live-layer.ts` does.

## Rules

- **First image without WebGL.** `<IsoStill>` draws the same scene as an SVG with the same isometric projection, `x' = (x − y) · cos 30°`, `y' = (x + y) · sin 30°`: streets, route, pucks, vans as small shapes.
  It is rendered on the server, shown at once, and stays when WebGL 2 is missing, when the device is `lite`, or when it asks for reduced motion. The live scene fades in over it.
- **Draw only when something changes**: one loop, stopped when the tab is hidden or the scene is off screen. Pixel ratio capped at 2. Pucks and street segments instanced or merged. Everything disposed on unmount.
- 60 images a second on an ordinary laptop with 30 vans and 110 stops. If a device falls under 30 for two seconds, call `onFail` and the still takes over.
- The canvas is `aria-hidden`; the screen around it says what happens in words.
- No tile, no font file, no texture fetched from outside.

## Done when

- [ ] A scratch page shows Lyon on 27 July (`replayVisits()`, `app-data/replay-routes.json`, `makeVans`, `vanAt` from `lib/replay/`): the whole branch, then close on van `LMA` driving to Givors with its route, bubble and lifted building. **Delete the scratch page before merging.**
- [ ] You looked at your screenshots at the four sizes, wide and close, and the route is the first thing the eye follows
- [ ] With the colours hidden, a `lost` and a `kept` stop still differ (halo, check)
- [ ] The still and the live scene show the same picture
- [ ] `npm run check` green; one journal line in `ORCHESTRATION.md`
