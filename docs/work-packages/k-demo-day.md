# K · A real day, replayed

**Folders**: `app/page.tsx`, `components/replay/`, `lib/replay/`, `scripts/build_replay.py`, `app-data/replay.json`, `tests/replay/`
**Merged. [Package P](p-demo.md) now rebuilds this page: where they differ, P wins.** The honesty rules below still apply.

**The first thing anyone sees.** About 60 seconds that make the problem and the product obvious, then the app itself.

## The idea
**Monday 27 July 2026, from 8 am, in Paris and Lyon at once.** Vans drive, visits happen, the clock runs. It is not an invented day: 106 real visits by 28 named technicians (two visits are unsigned), taken from the exports.
That day, **€1,690 of finished work never reached an invoice**, including the €718 compressor of job LY26-3228.

Two counters run side by side on the same visits:
- **What happened**: what Brévane really billed, and what slipped away;
- **With coldflow.ai**: what the engine bills from the very same reports.

## To do
1. **`scripts/build_replay.py`**: the day's visits with customer position, technician, time, duration, report, real invoice and amount owed, reusing `audit_losses.py`. Totals printed and tested.
2. **Two maps side by side**, stacked on a phone, from `lib/map.ts`. Small **3D vans** (three.js in a MapLibre custom layer, one simple shared model), one per technician, moving between their stops.
3. **The story, not a dashboard**: the clock, the two amounts and one caption at a time. Five or six moments in the day, each a real case: a part named in a report but missing from the invoice, a machine nobody identified,
   a visit stopped by a missing part. Slow down on the compressor: "€718 fitted. €86 billed."
4. **Interactive**: pause, drag the clock, tap a van to see its visit, switch What happened / With coldflow.ai at any time.
5. **Ending**: the day's total, then the yearly figure from `docs/key-figures.md`, then `<Doors />`.
6. **"Skip to the app" is always visible.** A judge in a hurry must never wait.
7. Reduced motion, slow device or no WebGL: a still version with the same facts.

## Honesty, this is a disqualification matter
- A discreet line stays on screen: **"A real day, replayed from Brévane's data. The right side is calculated."**
- Lyon's paper slips carry no time: their visits are spread over the day, in order, and we say so. Routes are drawn between stops, not real GPS tracks. Positions are approximate.
- Every amount comes from `replay.json` or the engine. No invented customer, call or saving. No minutes, kilometres or fuel saved: the data cannot prove them.
- 27 July is a stronger day than most: the average is about €770. The ending shows the yearly figure, so nobody is misled.

## Done when
- [ ] Understood with the sound off by someone who knows nothing about Brévane
- [x] Totals equal the script's: 106 visits, 82 in Paris, 24 in Lyon, €1,690
- [x] Smooth on an ordinary laptop, first image in under 2 s, still version on a phone if needed
- [x] The engine (package B) gives the same amounts as the script for the day's visits
