# Pitch, video and jury questions

Figures come from [`key-figures.md`](key-figures.md) only.

## Final pitch: 3 minutes, live, in English

| Time | On screen | Message |
|---|---|---|
| 0:00 - 0:25 | The film at `/film`, paused on its fourth beat, "The code prices it" | 27 July. A technician replaces a €718 compressor. Brévane sends an €86 invoice |
| 0:25 - 0:45 | One number | €185k of finished work never billed every year, in a company that can neither hire nor fire |
| 0:45 - 1:30 | The technician's screen | Like a delivery driver, the technician only sees the next stop. They speak, the right invoice goes for approval |
| 1:30 - 1:50 | Phone assistant | "When is he coming?", then a breakdown. It ends on one card: machine, symptom, access, parts to load |
| 1:50 - 2:15 | Marion's page | What ran alone, what waits for her, three decisions. The invoice we just created is counted |
| 2:15 - 2:35 | Commercial slide | What Marion gets on Monday, our cost vs our price, why she signs |
| 2:35 - 3:00 | A large QR code | "This is a real machine. Scan it." The jury leaves with the product in their hands, and keeps it open during the questions |

One speaks, one drives. Backup video open in a tab. At least five timed rehearsals.

## Video: under 2 minutes

Made from 14:00 to 15:30. Motion design is welcome, but with **real footage of the live app, URL visible**: judges score proof, not editing.

| Time | Content |
|---|---|
| 0:00 - 0:20 | The technician, the paper slip, €718 turned into €86 |
| 0:20 - 1:15 | The film at `/film` (one breakdown from the call to the cash, the same repair billed €804.11), then one full loop in the app, really filmed |
| 1:15 - 1:40 | Impact for Brévane, sourced figures |
| 1:40 - 1:55 | AI diagram and vision |

## What the company believes vs its exports

For the first 20 seconds and for jury questions. Every line is checked by `scripts/audit_beliefs.py` against the interview it quotes; figures in [`key-figures.md`](key-figures.md), section 4.

- Marion: "I'm sure we bill everything we do." The exports: 609 billable visits a year never invoiced, €185k.
- The CFO: "Our DSO is around 50 days." The exports: 67 days (our calculation: unpaid over 12 months of invoicing).
- The Paris dispatcher: "We fix 9 breakdowns out of 10 on the first visit." The exports: 69%.
- The Lyon director: "Half as many return visits as Paris." The exports: 36 per 100 breakdowns in Lyon, 34 in Paris.
- The warranty buyer: "We miss half of them." The exports: 70%.
- Collections: "I follow up on the large amounts first." The exports: 42% of invoices above €5,000 never chased, same as below €300.
- The Lyon dispatcher: "We sometimes bill the call-out fee to contract customers." The exports: 339 times in Lyon, 0 credit notes. coldflow.ai drafts the 353 credit notes, €50,244, and stops chasing those invoices.

Opening line, if needed: "Everyone at Brévane told us how the company works. Their own exports disagree, seven times out of seven."

## Likely questions

- **Is €185k real?** Last 12 closed months. We replayed the rate card and contracts on existing invoices, removed duplicates and matched invoices without a reference.
- **Can you recover the past?** Mostly not: an internal rule closes billing after six weeks. We stop the leak.
- **What if the AI misunderstands?** It calculates no amount. When in doubt it asks, and a human approves.
- **Another tool?** One fewer: it replaces paper and the current app.
- **What is AI and what is not?** Two things are a model: the phone assistant and the report reader. The map on Marion's page tags every step AI or Code.
- **Are you watching technicians?** No timer, no score. We track jobs, not people.
- **28,580 labels?** Nobody travels for that: labelled on each visit, at least 44% within a year.
- **Why not buy 18 licences for Lyon?** It would fix part of the leak. But that app improved neither warranties nor first-visit fixes, and does not talk to EBP.
- **And the €1M?** €185k proven, about €590k with cautious assumptions. We do not promise the million.
- **Does AI replace the two hires?** Up to 1.5 jobs by our estimate, and nobody leaves.
- **No network in a basement?** Answer with what is actually built.
- **Why this stack?** See [`architecture.md`](architecture.md).
