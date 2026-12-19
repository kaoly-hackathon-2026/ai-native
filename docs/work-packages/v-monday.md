# V · Marion's Monday message

**Folders**: `app/monday/` · **Branch**: `feat/monday` · **Account 3, first** · **Needs**: nothing
**Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

Marion asked: "tell me where we lose money, with a number, and what I do on Monday." She reads 120 emails a day. This is **one message with three decisions**, read in a minute on a phone or a laptop.

## What goes away

A long centred column: a huge red number, a grey box, then the next huge red number. All three amounts are red, though only one is money lost. **Write `MondayMessage.tsx` again from an empty file.**
Keep `mondayPoints()` and `demoSummary()` from `lib/followups/monday.ts` exactly: every amount, sentence, calculation line and belief comes from there.

## The composition

Reference 7 for the large thin figures on a pale mint to blue-grey page; reference 1 for the level of colour.

**A message, not a report.** The page opens like something Marion received:
- a small sender line: the snowflake, "coldflow.ai to Marion · Monday 1 December 2026";
- the title, large: **"Marion, three things this week."**;
- right under it, **the three amounts in one row, as the summary of the message**: each a figure with its three-word label and its tone, each a link that scrolls to its decision. On a phone they stack as three compact lines.

**Then three decisions, each a wide card, each with a different message and so a different tone:**

| Point (`id`) | Message | Tone of the amount and its icon tile |
|---|---|---|
| `collect`: overdue and never chased | Money waiting for a reminder | `wait`, `hourglass` |
| `renew`: contracts ending within 90 days | Revenue at risk, a date is coming | `wait`, `calendar` |
| `bill`: finished work never billed in a year | Money lost | `lost`, `receipt` |

Inside a card, in this order:
1. Top line: the number of the decision as a small Ink disc ("1"), the icon tile, a `<Tag>` naming the message ("Waiting", "At risk", "Lost").
2. **The amount, very large** (`figure`, up to `text-8xl` on a laptop), in its tone, with the `headline` sentence beside it on a laptop and under it on a phone, in Ink, 20 px. The amount and its sentence read as one sentence.
3. **"What you decide"**: the `decision` text in a soft block of the card's tone, with **one button** that goes to where the decision is carried out: `/office` for `collect` and `renew` ("Open the drafts"), `/route/E097` for `bill` ("See the technician's screen"). Secondary look: the page's one black pill is not here, a message has none.
4. **"Your team believes / the exports say"**, only when the point has a `belief`: two lines facing each other, joined by a thin line. Left, in quotes and `muted`, who said it and what they said. Right, in Ink, what the exports say. This contrast is one of our strongest ideas: give it room.
5. "How this is calculated": a `details` element, closed, holding the `calculation` lines and the `source`. Quiet, but one tap away for a judge.

**The demo's own trace**: what `demoSummary` shows today (what was approved or reported in this demo space) stays, at the top, as a `kept` soft line with a check: the message already knows what just happened.

**The end**: one sentence in `muted` saying where the figures come from and that nothing is sent, as today.

**On a laptop**: the title and the three-amount summary stay in a left column that does not scroll (about a third of the width); the three cards scroll on the right. **On a phone**: one column.

## Rules

- Coral appears once on this page: on the money lost. If everything is red, nothing is.
- No chart, no gauge, no percentage ring. Amounts of different kinds are never added together.
- English only: this page is for Marion as the jury reads it.

## Done when

- [ ] In five seconds a stranger can say the three amounts and which one is lost for good
- [ ] Every figure equals what `mondayPoints()` returns; `tests/followups.test.ts` green
- [ ] The "believes / exports" pair is the second thing the eye goes to in each card
- [ ] Checked at the four sizes, no sideways scroll; `npm run check` green; one journal line in `ORCHESTRATION.md`
