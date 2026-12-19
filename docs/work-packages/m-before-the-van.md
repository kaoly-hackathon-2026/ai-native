# M · Before the van leaves

**Folders**: `scripts/build_trip_checks.py`, `app-data/trip-checks.json`, `lib/trips/`, `tests/trips/`, `components/technician/` (after #13 is merged), `docs/key-figures.md` (new lines only)
**Branch**: `feat/trip-check` · **Needs**: C merged (#13); F merged (#12) for step 3 · **Slot**: 13:15 - 13:55

Two checks the technician gets before driving, both computed by code. The model plays no part here.

## To do
1. **"Is this trip still needed?"** `scripts/build_trip_checks.py` writes `app-data/trip-checks.json`.
   - Rule: a scheduled return visit (`interventions_planifiees.csv`, `type=revisite`) whose original job (`intervention_origine`) already has a **resolved** return visit in the history.
     Measured at 12:55: **23 of 75 Paris returns**, and in 15 of them that earlier return was invoiced. Lyon: do the same if its files link a return to its origin, otherwise say "Paris only".
   - Read the earlier return's report before flagging: if it fixed another fault or another machine, no flag. Keep the earlier visit's ID, date, technician, outcome, invoice number and the technician's words.
   - Add the measured figure to `docs/key-figures.md` with the script as its source.
   - **On "my next stop"**: one notice, never a cancellation. "This repair may already be done: return visit on 26 November, invoiced. Check with the office before you go."
   - If `chooseSuggestion` returns a leak check for that customer: "If the office confirms, use this slot for the leak check on the cold room."
   - ⚠️ **PLAN-2026-0064**, the Essentiel reference case of `contract.md`, is in the list (earlier return `INT-IDF-2026-17830` → `-17831`, invoiced). Tell Lenny and package J before the video: either the demo shows the flag on purpose, or it uses another stop.
2. **The part is in another van.** When the stop needs a part that is not in this technician's van: the colleague working the same day who has it in their van (`vanStock`), nearest postcode first, otherwise the warehouse.
   One line: "Karim (E065) has it in his van and works in the 11th today." Reuse `lib/planning/stock.ts` from F; do not write a second stock calculation. Nothing moves by itself.
3. **In the live activity view** (after #12 is merged, agree with its author on the exact spot): the same "may already be done" flag on the stop, and the office confirms or keeps the trip.
4. **Only if 1 to 3 are merged by 13:40: the customer signs on the phone** at the end of the report, finger on the screen, saved with the report. The office sees "Signed by the customer at 14:32".
   It replaces the signed paper slip and settles disputes. The new event field goes in its own small pull request on `lib/types.ts`.

## Done when
- [ ] The count in `trip-checks.json` matches the script's output and `docs/key-figures.md`
- [ ] No trip is cancelled or hidden by the app: a person decides
- [ ] Works on a real phone at 390×844, EN / FR switch, no raw code on screen
- [ ] Journal line in `ORCHESTRATION.md`
