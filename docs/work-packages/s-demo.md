# S · The demo: one van, one repair, told twice

**Folders**: `app/page.tsx`, `components/demo/` (new), `components/replay/` (to delete once unused), `lib/replay/`, `tests/replay/`
**Branch**: `feat/demo-film` · **Account 1, after [R](r-city.md)** · **Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

The home page, the first thing the jury sees. It must be **understood in 20 seconds and remembered**.

## What goes away

The two boxes side by side, "Today" against "With coldflow.ai", with the same map drawn twice and figures in the corners. The floating control panel with a city switch. The second page under the fold.
**Write the new page from an empty file.** From the old one keep only what calculates: `lib/replay/day.ts`, `timeline.ts` (`makeVans`, `vanAt`, `clockText`), `components/replay/clock.ts` and `use-film.ts` if they help.

## The idea

**One screen, one city, one van.** We follow a real van to a real repair and see what became of it. Then the same repair again, with coldflow.ai. The comparison is in time, not in space: **first what happened, then what should have**, on the same building.

The day is real: Monday 27 July 2026, 106 visits. The repair is job `LY26-3228`: in Givors, van `LMA` fits a compressor. Brévane billed €86 of the €804.11 owed.

## The stage

- The scene of R fills the whole window (`100svh`), edges fading into the page. Nothing is boxed.
- Top left, the logo. Top right, "Open the app" as a quiet glass pill, always there, and the sound switch.
- **Bottom centre, the caption**: one line of large text (`text-3xl` to `text-5xl`), one smaller line under it, sitting directly on the scene over a soft white veil. No card around it. It changes with a short rise.
- **The amount of the moment is the largest thing on screen**, centred above the caption or pinned to the building it comes from by a thin line. `text-lost` when it is lost, `text-kept` when it is billed. It counts up, with tabular figures.
- Under the caption, one thin line: play or pause, the clock (`09:47`) and a progress line with one dot per chapter. Small and quiet: it is a control, not the subject.
- At the very bottom, the honesty line, small but readable.
- On a phone: the same stage. The scene takes the top 55%, the amount and caption the rest; cards pinned to buildings become full-width sheets above the caption.

## The film, about 50 seconds

Every amount, name, time and count below is read from the visits (`replayVisits()`, `engineInvoice(visit)`, `dayTotals()`): **nothing is typed in a component**. The words are ours.

| # | Seconds | The scene | Words on screen |
|---|---|---|---|
| **0 Opening** | still | Lyon from above, vans parked at the depot, streets pale. In the centre, the title and **one large play button** (Ink disc, about 120 px, with the soft light behind it). Nothing moves until it is pressed | **"A €718 compressor. An €86 invoice."** · "Monday 27 July 2026 at Brévane, replayed from its own data." · under the button: "Play · 50 seconds" |
| **1 The vans leave** | 5 | 08:00. Lyon's vans leave the depot together, their routes drawing themselves behind them | "08:00. 6 vans leave Vénissieux." · "24 visits today in Lyon, written on paper slips." |
| **2 The repair** | 10 | The camera glides down onto van `LMA`: bubble "LMA", thick blue route with its chevrons, the clock running. The van reaches Givors; the customer's building rises (`lifted`), its puck turns `live` | "Givors. A compressor has died." · then "The technician fits a new one. Machine running." |
| **3 What happened** | 9 | **A paper slip** stands up from the building: a small tilted off-white sheet with the technician's real French words (`frenchReport`) and their English meaning under it. It slides aside and **the invoice Brévane sent** takes its place: one line, "Labour €86". Below it a hatched, coral-edged empty line: "Compressor · not on the invoice". The puck turns `lost`, its coral halo spreads | Amount: **"€718 never billed"** in `text-lost` · "The part is on the slip. Nobody typed it on the invoice." · `<Tag tone="lost" icon="receipt">` "Billed 8 days later" if `invoicedOn` allows |
| **4 The same repair, with coldflow.ai** | 11 | The slip and invoice fold away. A small chip says "Same repair, with coldflow.ai". **A phone card** stands on the building: a voice line moves while the technician's words appear. Then **the invoice builds line by line** from `engineInvoice`: labour, then the compressor, then the total. The coral halo turns green, the puck turns `kept` | Amount counts from €86 to **"€804.11 billed"** in `text-kept` · "He says what he fitted. The code prices it. The office approves." · `<Tag tone="wait" icon="user">` "Waiting for the office's approval" |
| **5 The whole day** | 9 | The camera rises over Lyon and the clock runs to 18:00. Every van drives its route; each puck turns `kept` or `lost` as its visit ends, and the lost ones keep a small amount standing above them. The total grows in the centre. Then the scene glides to **Paris**: 82 visits, every puck green | "€1,690 of finished work never billed, in one day." · then "Paris reports on a phone: €0 lost. Lyon reports on paper." |
| **6 With coldflow.ai** | 4 | Back over Lyon. Starting from the depot, the coral pucks turn green one after the other, like a wave. The total counts down to €0 | "The same reports. Every repair billed." · "Nobody hired, nobody retyping slips." |
| **7 End** | still | The scene calms and dims a little | **"€185k a year."** as a very large figure · "of finished work never billed. An average weekday is about €770." · one black pill: **"Open the app"** · a text button "Play again" |

- The slip, the invoices and the phone are **objects in the scene's world**: white cards with a soft shadow, a thin stem down to the building, tilted two or three degrees, appearing with a short rise. Never a panel in a corner.
- The invoice lines use the engine's own labels in human words. The slip shows the French original, as written.
- Chapter 5's lost amounts come from each visit's `lost`; the day's total from `dayTotals()`. The yearly figure and the average are in [`docs/key-figures.md`](../key-figures.md): keep the source comment next to them.

## Around the film

- **Controls**: play and pause, drag the progress line, click a chapter dot, space bar. Arrow keys move one chapter.
- **Tap a puck** at any time: the film pauses and that visit's sheet opens (customer, what was done, billed, owed). Close it to carry on.
- **"Open the app" works at any second**, and `/app` is prefetched when the film starts. The end's button uses `<OpenTheApp>` from `components/Entrance.tsx`.
- **Reduced motion, `lite`, no WebGL**: no film. The page shows chapters 3, 4 and 5 as three still pictures under each other with the same words and amounts, drawn with `<IsoStill>`, then the end.
- Sounds: `tick` when a chapter starts, `success` on the €804.11, as `lib/sound.ts` offers. Nothing else.

## Honesty, a disqualification matter

- Always on screen: **"A real day, replayed from Brévane's data. The coldflow.ai invoice is calculated by our engine from the same report. Positions and roads are approximate."**
- Lyon's slips carry no time: its visits are spread over the day in order. Say it in the "How this is calculated" note at the end, with the day's totals, as today's page does.
- The bubble shows `LMA` because the slip is signed with initials, and two technicians share them: never invent a first name.
- No kilometre, minute or fuel saved. No amount that is not in the data. 27 July is stronger than an average day: the end says the average.

## If time runs out

Cut the Paris glide of chapter 5, then tapping a puck, then the cards' tilt and stems. **Never cut chapters 2, 3 and 4.**

## Done when

- [ ] Someone who knows nothing says after chapter 4: "they fitted an expensive part and forgot to bill it; with this, it gets billed"
- [ ] The eye never has to choose between two halves of the screen
- [ ] The route, the van and the amount are each readable in a screenshot shrunk to a third of its size
- [ ] `tests/replay/` still pass; a new test checks that every amount shown in the film equals the data and the engine (€86, €718, €804.11, €1,690, €0 in Paris)
- [ ] Under 60 seconds, 60 images a second on a laptop, first image in under 2 seconds, checked at the four sizes, with reduced motion and without WebGL
- [ ] `docs/pitch-and-video.md` and `docs/product-spec.md` ("The first minute on the site") say what the page now shows; one journal line in `ORCHESTRATION.md`
