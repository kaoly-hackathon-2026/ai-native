# L · Proof the jury can run

**Folders**: `app/proof/`, `app/api/proof/`, `lib/proof/`, `tests/proof/`, `tests/engine/real-invoices.test.ts` (move its classifier out), `docs/architecture.md` (agent table), one text link in `components/Doors.tsx`
**Branch**: `feat/proof` · **Needs**: nothing, the engine is on `main` · **Slot**: 13:15 - 13:55

Why: the jury's agents look for fakes, and "hard-coded or simulated results" disqualifies. Today our best proof sits in a test file nobody sees:
the engine reproduces Brévane's real invoices (`tests/engine/README.md`: Paris 119 of 120 within €1). We put it on a page the jury runs themselves.

## To do
1. **`lib/proof/run.ts`: `runProof(): ProofResult`**, server only, no AI model, no hard-coded result.
   - **Real invoices**: the 300 cases of `tests/engine/invoice-cases.json` through `calculateInvoice`. Count within €1 by branch and plan, and every gap by reason.
     Move the gap classifier out of `real-invoices.test.ts` into `lib/proof/` so the test and the page share one piece of code. The test must still pass.
   - **Reference cases**: the three cases of `contract.md`, expected against obtained.
   - **Data traps**, checked on what the server really holds (`app-data/`; `data/` is not deployed):
     duplicate visit IDs (none left after removing the 326 duplicate rows), LMA and DDE visits flagged as ambiguous and never assigned to one person,
     machine install dates all parsed, `CLI-30xxx` duplicates linked only with proof (64 of 122). Pick only checks that `app-data/` can really answer; drop the others.
   - Each line: title, source file, expected, obtained, PASS or FAIL, milliseconds. One timestamp for the whole run, from the server.
2. **`/proof`**: "How we check our numbers". One primary action: **Run the checks**, which calls `POST /api/proof` and shows the list.
   Headline sentence computed from the run, for example "Paris: 119 of 120 real invoices reproduced to the euro".
   The Lyon gap is the finding, not an excuse: "62 Lyon invoices charged contract customers for what their contract includes. The engine is right; see the credit notes" (link to `/office` once package N lands).
3. **Who does what**: a short table on `/proof` and in `docs/architecture.md`: each AI step and each code step, what it reads, what it writes, what a person approves. Nothing is sent.
4. **Links**: a small text link "How we check our numbers" under the doors in `components/Doors.tsx`; the README links to it (tell package J).

## Done when
- [ ] Every number on `/proof` comes from the run; changing an engine rule changes the page
- [ ] `npm test` still passes with the shared classifier
- [ ] The page works at 390×844 and 1440×900, no raw code on screen (`INT-IDF-…` is fine as a visit number, `piece_a_commander` is not)
- [ ] Journal line in `ORCHESTRATION.md`
