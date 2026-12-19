# X · The office: today, live

**Folders**: `app/activity/`, `components/activity/` · **Branch**: `feat/activity-scene` · **Account 3, after [W](w-office.md)**
**Needs**: the scene of [R](r-city.md), merged. If it is not, do everything below around the current map and swap the map last.
**Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

The scheduler's one view: who goes where today, what is stuck, and what coldflow.ai suggests. It replaces Excel, the whiteboard and "when is he coming?" calls.

## What goes away

A tall white panel of text on the left, and a blank map with a few dots in **one random colour per technician**: colour that says nothing. A legend that explains the dots in a paragraph.
**Write `ActivityView.tsx` and the map part again from an empty file.** Keep what decides and saves: `suggestGroups`, `applyEvents`, `releasableReturns`, the trip checks ("this repair may already be done"), the live events and every action (accept a group, schedule a return, repair confirmed, keep the trip).

## The composition

Reference 2: the map is the page, and one panel floats over it.

**The scene fills the window**: `<IsoScene>` with the day's stops, fading at its edges, under everything. No tiles.
- Each stop is a puck in the tone of its state: plain scheduled, `live` in progress, `wait` waiting for a part, `kept` reported, `lost` halo for an urgent breakdown that nobody has started. A breakdown just logged by the phone assistant drops in with a pulse.
- **No colour per technician.** A technician is a name: hovering or selecting a puck shows a bubble ("Laurent · 13:30 · Grand Hôtel des Voyageurs Sud 49") and draws **that technician's day as the thick blue route** through their stops, in slot order, from the depot.
- `streets`: the day's routes are straight lines between stops unless road paths exist; say "Positions are approximate" in the small line at the bottom.
- Paris, Lyon or both: choosing a branch glides the camera (`view`). Choosing a day changes the stops.

**One floating panel, bottom left on a laptop, a bottom sheet on a phone**: glass, round, never taller than 70% of the window, scrolling inside.
- Its head: the day and branch choices, and two figures with their words: "55 to decide" and "51 visits".
- **Decisions first, one card each, sorted by what they save.** A card is: an icon tile in its tone, one sentence, and its two buttons.

| Decision | Tone and icon | Words | When selected, the scene shows |
|---|---|---|---|
| Group two visits into one trip | `live`, `route` | "Laurent is already in Lyon 6e at 13:30. Move the 15:30 visit of Thomas to him: one trip instead of two." | Both technicians' routes; the trip that would disappear dashed and fading; the receiving route thick |
| A part has arrived for a waiting return | `kept`, `box` | "The pump for Le Saigon Bis 8 is in the warehouse. Schedule the return." | The stop lifted as a building, the warehouse highlighted, a line between them |
| This repair may already be done | `wait`, `alert` | Today's two facts, then "Repair confirmed" and "Keep the trip" | The stop lifted |
| An urgent breakdown, not started | `lost`, `alert` | The customer, their words, the three likely parts | The stop with its halo |

  Keep today's sentences where they exist; these are the tone and structure.
- Above the cards, the week's total as one sentence in a `live` soft line: "Accepting every group avoids 52 trips this week." The number comes from the planning code.
- A second tab, "Visits": the day as a list grouped by technician, each visit one line with its state tag. Selecting a line selects its puck, and the other way round.
- After a decision: the card folds to one line with a `kept` check, the scene updates, and `play("success")` once it is saved.

**Top right**: the "Live" state as a tag (`live` with a pulsing dot, `lost` "Offline" when the connection drops), and the sound switch.

## Rules

- Count trips, never kilometres, minutes or fuel.
- Nothing is cancelled or moved without a person pressing a button.
- Keyboard: the panel is reachable first; every decision can be taken without touching the scene.
- No WebGL or reduced motion: `<IsoStill>` with the same pucks, and the panel unchanged.
- English only.

## Done when

- [ ] In five seconds a stranger says what is urgent, what waits for a part, and what the product suggests
- [ ] Selecting a group shows on the scene which trip disappears
- [ ] Accept a group, schedule a return, confirm a repair: each saved, and the technician's screen follows (`/route/…`)
- [ ] `tests/planning/` and `tests/trips/` green; checked at the four sizes; `npm run check` green; one journal line in `ORCHESTRATION.md`
