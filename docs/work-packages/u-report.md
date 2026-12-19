# U · The technician: the report, from voice to invoice

**Folders**: `components/technician/ReportFlow.tsx` and new files next to it, `components/technician/SignaturePad.tsx`, `tests/technician/`
**Branch**: `feat/report` · **Account 2, after [T](t-next-stop.md)** · **Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

The heart of the product: the technician says what they did, and the right invoice appears. This is the moment filmed for the video and done live in the final.

## What stays exactly as it is

The steps and what they do: `ready`, `typing`, `working`, `failed`, `result`, `suggestion`, `done`. The calls in `report-api.ts`, the recorder, what is saved, the signature's format, every error sentence and its retry.
**Rewrite what each step looks like, from an empty file.**

## The thread

The report is the next piece of the route line of T. At the top of the report, **three steps on one short horizontal blue line**: "Say it", "Check", "Sign". The current one is a filled blue disc, done ones are green with a check.

## Step by step

**Say it** (`ready`)
- A calm, almost empty screen: one sentence ("What did you do?"), and **one large round Ink button, 112 px, with the mic**, in the middle of the lower half where a thumb reaches it.
- **While recording** (crafted moment): the button stays Ink, and a ring of `live` blue around it follows the real loudness of the voice; a blue `<Tag icon="mic" tone="live">` says "Listening". The hint sentence stays under it. One press stops.
- Under it, always: "Type instead", a real text button. In `typing`, a large field with today's placeholder, and "Speak instead".

**Reading** (`working`): the snowflake turning, the sentence "Reading your report…". If the technician's words are known, show them above in quotes so they see they were heard.

**Check** (`result`): what was understood, then what it costs.
- **What I understood**: one row per fact, each with its icon tile, the value large:
  - machine (`cold`), result (`check`): "Fixed" as `<Tag tone="kept">`, "A part is needed" and "A quote is needed" as `wait`, "Not fixed yet" and "Customer absent" as plain;
  - time spent (`clock`); parts fitted (`box`), each by its human name.
  - **Anything unsure or asked back** by the engine is a `wait` soft block with the question and the answer button ("Answer", by voice or text). It comes first.
- **The invoice** is a **receipt**: a white sheet a little narrower than the card, with a zigzag bottom edge, lifted with a shadow: the paper slip it replaces.
  - Its lines **appear one by one**, 150 ms apart (crafted moment), each with label and amount in tabular figures.
  - A line that costs nothing because of the contract or the warranty stays visible with `<Tag tone="kept" icon="shield">Covered by the contract</Tag>` or "Under warranty", amount struck through.
  - The total: the largest figure of the screen. Under it one `<Level>` running from coral to green as the lines add up.
  - Warranty: `kept` tag when it applies, plain "No warranty" otherwise, the `Notice` when it could not be checked.
  - "The office will check": a `wait` soft block with `<IconBadge name="user">` and the list.
- Bottom, fixed: the black pill **"Looks right"**, and the text button "Fix something".

**Sign**: the customer's signature pad on a white sheet with a dotted baseline and a `pen` icon: "The customer signs here". "Clear" as a text button. Skipping stays possible exactly as today.

**Before you leave** (`suggestion`): one card with `<IconBadge name="spark" tone="live">`, the suggestion and its reason in one sentence, and two equal buttons: "Interested", "Not now". No price.

**Sent** (`done`): the route line's node turns green with a check (crafted moment), `play("success")`, one sentence: "Report sent to the office." Then the black pill **"Next stop"** with the next customer's name and time inside it.

**Failed**: the `Notice` with its sentence, the black pill "Try again", and what was said kept on screen: nothing is ever lost.

## Rules

- Each step starts at the top of the screen and keeps its main button fixed at the bottom.
- Only the two crafted moments animate for more than 300 ms; all of it stops with reduced motion.
- No sound while the microphone records.
- Amounts are the server's: never recompute or round in the screen. No internal code (`part_needed`, a part reference alone) on screen.
- Without a Mistral key in your session, mock the model's answer in the browser test only, and say so in the pull request.

## Done when

- [ ] The full loop at 390×844 on `PLAN-2026-0012` (expected €176.03 excl. VAT, suggestion: replacement) and on `PLAN-2026-0064` (expected €55.78, labour covered by the contract, warranty expired), in EN and FR
- [ ] A filmed-looking screenshot of the receipt: one glance says what is billed, what is covered, what the office checks
- [ ] Every error path shown once: no network, microphone blocked, unreadable report
- [ ] Checked at the four sizes; `tests/technician/` and `npm run check` green; one journal line in `ORCHESTRATION.md`
