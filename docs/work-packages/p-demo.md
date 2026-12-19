# P · The demo: today against coldflow.ai

**Folders**: `app/page.tsx`, `components/replay/`, `lib/replay/`, `scripts/build_trips.py`, `app-data/trip-roads.json`, `tests/replay/`
**Branch**: `feat/demo` · **Needs**: O; the live activity view (#12) merged, for `suggestGroups` · **Suggested**: Fable 5.2, high effort
Rebuilds [package K](k-demo-day.md). Its data, its amounts, its tests and its honesty rules stay.

## What is wrong today
- Left is Paris and right is Lyon, while the text speaks of before and after. **Nobody can see what is being compared.**
- Both versions draw the same roads, so nothing looks optimised.
- It starts by itself: people scroll past instead of watching.
- White map, thin lines, small vans: correct, not memorable.

## The idea
**Left: Today. Right: With coldflow.ai.** Always the same place, the same customers and the same clock on both sides. Only the way of working changes. The eye does the comparison before reading a word.

### Opening
The pale 3D city, softly lit, vans parked. One short sentence and **one very large play button in the middle**. Nothing moves until it is pressed.
"Open the app" stays in the corner, quiet.

### Act 1: fewer trips
The same **190 real visits planned for 1 to 5 December**, drawn trip after trip on both maps while two large numbers count up.

| | Today | With coldflow.ai |
|---|---:|---:|
| **Trips** | **187** | **135** |
| Paris | 141 | 106 |
| Lyon | 46 | 29 |

Measured on 19 December at 13:05 by running `suggestGroups` from #12 on `app-data/stops.json`. A **trip** is one technician going to one postcode on one day. Same visits, same technicians, 52 trips fewer.

- **One trip, one thick line.** The left side ends up tangled, the right side clear. If the two pictures do not look different with the numbers hidden, the act has failed.
- Start in Paris, then Lyon, one city at a time on both sides.
- **Slow down once**, on a real group: several technicians going to the same area on the left, one on the right. Zoom in, say why in one sentence, zoom out.
- End on the two numbers alone, very large.

### Act 2: every repair billed
The replayed day, 27 July 2026, with the same left and right. Hold on the compressor: the same van, the same report, **€86 billed on the left, €804 on the right**. The light of package O goes from coral to green.
Then the day's €1,690, and the €185k a year. At most three moments instead of six.

### End
One sentence, one large button: **Open the app**. It leads to `/app` through the transition of [package Q](q-app-entrance.md). The four doors leave this page.

## To do, in this order, each one merged as soon as it works
1. **Play button and nothing automatic.** Pause, replay and the clock stay, discreet.
2. **Left is today, right is coldflow.ai**, everywhere, with the two labels always visible.
3. **Act 1.** The plans come from `allStops()` and `suggestGroups()`, calculated when the app is built. `scripts/build_trips.py` only fetches the roads, once, for both plans:
   one request per technician and day with all its stops, as `build_replay.py` does. A test checks that the lines drawn equal the trips counted, and that both sides hold the same 190 visits.
4. **The map of reference 2**: tilted, pale raised buildings where the free base map has them, thick routes with arrows, larger vans, a bubble with the technician's first name. Only one floating panel per side.
5. Act 2, then the end.
6. Phone: the two maps stacked, today above. Reduced motion or no WebGL: both final pictures side by side with their numbers.

## Honesty, this is a disqualification matter
- On screen during act 1: **"190 real visits, 1 to 5 December. The right side is our suggestion; the office accepts each change."** During act 2: the line of package K.
- The trip numbers come from the planning code, never typed in a component. If #12 changes before it is merged, the numbers follow it.
- **No kilometre, hour, fuel or percentage of time saved**, even though the lines look shorter: the data cannot prove them. Positions and roads are approximate, and we say so.
- Two different weeks: say the date of each act. Never add trips and euros together.
- No timer, score or ranking of technicians.

## Done when
- [ ] Someone who knows nothing says within 10 seconds "left is now, right is with the product, and it needs fewer trips"
- [ ] A visitor presses play without being told to
- [ ] Under 60 seconds from play to the end
- [ ] 187 and 135, or the new result of the planning code, are in `docs/key-figures.md` with their source
- [ ] Smooth on an ordinary laptop, first image in under 2 s, checked at the four sizes
- [ ] Tell package J what changed: the pitch and the video open on this page
