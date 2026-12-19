# N · Credit notes, the biggest unpaid invoices, what the company believes

**Folders**: `lib/followups/`, `app/office/`, `app/monday/`, `scripts/build_followups.py`, `scripts/audit_beliefs.py`, `docs/key-figures.md` (new lines only), `docs/pitch-and-video.md` (beliefs section)
**Branch**: `feat/credit-notes` · **Needs**: G merged (#14), or branch from it · **Slot**: 13:15 - 13:55

## To do
1. **Credit notes for overcharged contract customers.** Lyon billed contract customers for travel, labour or parts their contract includes (`scripts/audit_losses.py`, section 2; 62 of 150 Lyon cases in `tests/engine/README.md`).
   - A new draft kind in `/office`: **credit note**. The amount is what was invoiced minus what `calculateInvoice` says was owed. No model gives an amount.
   - Link it to the customer's dispute email when one exists in `courriels.jsonl` (file names and subjects only), and take that invoice out of the reminder pile.
   - Draft in French with its English version: "Votre contrat Confort inclut le déplacement. Voici un avoir de 48,00 € HT." A person approves.
   - Why it matters: coldflow.ai does not only find money, it makes billing fair, and a disputed invoice blocks the customer's other payments.
2. **The biggest unpaid invoices first.** Check with a script whether a few large installation or deposit invoices hold most of the overdue money, and how many never got a reminder.
   Nothing is quoted before the script says so.
   If it holds: reminders sorted by amount (already the case?), and Marion's first decision names the count ("Chase these N invoices") instead of a spread total.
3. **What the company believes vs its exports.** `scripts/audit_beliefs.py`: one line per belief, the interview file it comes from, the figure the exports give.
   Candidates, keep only those the script confirms: "we bill everything we do" (president) · "our DSO is about 50 days" (CFO) · "9 breakdowns in 10 fixed first time" (dispatchers; we measure 69% and 68%) ·
   "Lyon has half as many return visits" (Lyon director) · "we miss half the warranties" (warranty buyer) · "the small invoices are the ones I never get to" (collections).
   - In `/monday`: under each of the three points, at most one line: "You told us … The exports say …". No new block.
   - In `docs/pitch-and-video.md`: the full list for the first 20 seconds of the pitch and for jury questions (tell package J).
4. **Only if 1 to 3 are merged by 13:40: a note for the warehouse** in `/office`: the references to add to the 2019 van kit, from the parts that stopped breakdown visits (26 of 378 references cover half of them, `audit_losses.py`, section 4).

## Done when
- [ ] Every new amount and count comes from a script and is in `docs/key-figures.md`
- [ ] A credit-noted invoice never also gets a reminder
- [ ] The Monday message still reads in 30 seconds: three amounts, three decisions
- [ ] Journal line in `ORCHESTRATION.md`
