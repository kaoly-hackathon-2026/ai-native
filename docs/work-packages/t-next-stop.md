# T · The technician: my next stop

**Folders**: `components/technician/RouteScreen.tsx` and new files next to it, `components/technician/MachineScreen.tsx`, `app/route/`, `app/m/`, `tests/technician/`
**Branch**: `feat/next-stop` · **Account 2, first** · **Needs**: nothing · **Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

The screen the jury opens on their own phone. Its user is 45, has cold or greasy hands, stands in a basement, and wants **the next address and what to bring**, at arm's length, in one second.

## What goes away

A white card on a white page, where time, address, machine, customer's words and part are five grey paragraphs of the same weight. **Write `RouteScreen.tsx` again from an empty file.**
Keep what feeds it: `StopView` and the builders in `views.ts` and `build.ts`, `useLiveEvents`, `applyEvents`, the scanner, `ReportFlow` (rebuilt in [U](u-report.md), after this).

## The composition, on a phone (390×844 first)

Reference 3: one big card in focus on a tinted page, the next one peeking behind.

**The page** is not white: a frost gradient (`bg-surface` to `line`), with one soft `<Light>` behind the top of the focus card. White cards stand out on it.

**1. Top**: logo, EN / FR, sound. Under it one line: first name and date ("Laurent · Tuesday 1 December").

**2. The day as a route line.** Down the left edge of the screen runs **one thick `live`-blue line, 6 px, round**: the day's route. Each stop is a node on it:
- done: a `kept` green disc with a check, and the stop folded to one line ("08:00 · Le Saigon Bis 8 · Reported");
- **now: a large blue disc with the van icon, and the focus card hanging from it**;
- later: a hollow white disc with a blue ring, and a compact card (time, customer, one tag).
The part of the line already done is solid; the part ahead is paler with small chevrons, the same language as the demo's route. This line replaces any "stop 2 of 4" counter.

**3. The focus card**: white, `rounded-card`, a real shadow, full width minus the line. From top to bottom:

| Row | What | How |
|---|---|---|
| Time | The slot, **very large** (`text-4xl`, thin figures): "13:30 – 15:30" | `<IconBadge name="clock" tone="live">` in front. To its right the tags: `<Tag tone="lost" icon="alert">Urgent</Tag>` only when `urgent`; the visit's reason (`reason`) as a plain tag |
| Customer | The name, the largest text (`text-3xl`, medium) | Up to two lines, never cut |
| Address | The street and town, 18 px, in `text-live`, the whole row is the link to directions (`directionsUrl`) | `<IconBadge name="pin" tone="live">` and a small arrow at the end: blue means "where to go" |
| Machine | Name and brand, then place and year in `muted` | `<IconBadge name="cold" tone="plain">` |
| The customer said | Their French words in quotes, the English under it in `muted` | `<IconBadge name="chat" tone="plain">`. If the translation failed, say so in one short line, as today |
| **Bring** | The part's name, large, and where it is | **The whole row is a soft block in its state's tone**, with `<IconBadge name="box">` in the same tone: `kept` when it is in the van or has arrived for this job ("In your van", "Ready at the warehouse"); `wait` when it is at the warehouse or in the other branch; `lost` when it is out of stock everywhere. Keep today's exact sentences from `PartToBring` |
| A colleague has it | "Thomas has one in his van today, in Lyon 6e" | A `live` soft block with `<IconBadge name="user">`, only when `colleagueWithPart` |
| May already be done | "This repair may already be done" and its two facts | A `wait` soft block with `<IconBadge name="alert">`, only when `mayBeDone`; the office's answer, when it comes through the live events, replaces it as today |

No row appears without its data: no "none", no dash.

**4. The action**, fixed at the bottom of the screen on a frosted strip, always visible: one black pill, 64 px high, full width, with the mic icon: **"Report this visit"**. Next to it a round glass button with the scan icon ("Scan the machine" as its accessible name and as a word under it).
Pressing the pill opens the report ([U](u-report.md)) as the next step of the same card, never a new page.

**5. When the day is finished**: the line is green from top to bottom, and one calm card says so with the snowflake.

**On a tablet or a laptop**: the same column, 30 rem wide, centred, with the route line on its left; nothing stretched, no second column.

## The machine page, `/m/[token]`

The 3D machine of `components/machine/` stays as it is: it is the best object we have. Rebuild the page around it with the same rules.
- **Customer view**: the machine, then **the next visit as a ticket** (`<IconBadge name="calendar" tone="live">`, the day and slot large; or "No visit planned" plain), the last visit as one line with a `kept` or `wait` tag, and one black pill: "Report a problem with this machine". Nothing internal.
- **Technician view**: contract and warranty as tags (`kept` "Under warranty until…", plain "No warranty", `wait` "Contract ending"), parts fitted before with where they are (same tones as "Bring"), and the last visits on a thin route line, most recent first.
- The "Customer / Technician" switch stays, as do the errors and their retry.

## Rules

- Everything in EN and FR through `t(…)`; every sentence that exists today keeps its meaning.
- Touch targets at least 56 px high. The whole address row, the whole peeking card are pressable.
- Nothing calculated changes. `tests/technician/` stay green; the customer view still shows no internal code.
- Old phones: no blur on the cards, the `lite` class respected, no WebGL on this screen except the machine viewer that is already there.

## Done when

- [ ] At 390×844, held at arm's length, you find the time, the address and what to bring in one second each, by their icon and colour
- [ ] Shown: a stop with a part ready (`PLAN-2026-0012`, technician `E097`), one with "may already be done" (`PLAN-2026-0064`), an urgent one, a day with a reported stop, a finished day
- [ ] Hide the colours: every state is still said by a word and an icon
- [ ] Checked at the four sizes in EN and FR, no sideways scroll, nothing cut
- [ ] `npm run check` green; one journal line in `ORCHESTRATION.md`
