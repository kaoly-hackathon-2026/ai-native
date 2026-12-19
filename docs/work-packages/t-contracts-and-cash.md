# T · Contracts that leave, customers who pay late, data traps

**Folders**: `scripts/hidden_findings.py` (new sections 7 to 10 only, at the end), `docs/key-figures.md` ("Follow-ups and contracts" and a new "Data traps we handle" section), `AGENTS.md` (the "Figures and data traps" list only)
**Branch**: `docs/contracts-and-cash` · **Needs**: nothing · **Slot**: 30 min · **No app change**

Every figure below was measured at 15:05: rerun it in the script before writing it down.

## To do
1. **Express renewal loses customers.** Since the 2023 contract model, renewal needs the customer's signature (`reconduction=expresse`).
   Express: **223 of 508 lapsed (44%)**, €306k a year. Tacit: **129 of 1,167 cancelled (11%)**. Never write "tacit contracts lost none": they lose fewer, by cancellation.
   Lapsed per year: 109 in 2025, 97 in 2026, €127k a year of contracts in 2026. The renewal drafts already exist in `/office`: this is the pitch line, not a new screen.
2. **Skipped preventive visits.** Paris contracts: lapsed 0.96 preventive visits on average, active 2.23. **Per year of contract: 0.90 vs 1.21.**
   Quote the per-year figures, as a correlation: active contracts lived longer, so the raw ratio overstates it. No preventive visit in December, January or February.
3. **Chains pay late.** Paris, paid invoices: median **102 days** for customers with a chain name (`enseigne_groupe`), **35** for independents. Do the same for Lyon if a field allows it, otherwise "Paris only".
4. **Receivables, what not to say.** Paris unpaid €2.75M, €1.89M with no reminder, but **€1.24M of that is not due yet**. Overdue with no reminder: €645k Paris, €804k both sites (already in key figures).
   Small invoices under €500 incl. VAT: 2,361 unpaid in Paris, **1,472 overdue**: print their amount. Add "€1.9M never chased" to the "Do not use" table with the reason.
5. **Data traps**, in `docs/key-figures.md` and one line each in `AGENTS.md`:
   - **37 SIRET numbers appear in both the Paris and the Lyon customer files**: the same customer created twice across branches (`audit_levers.py` section G already prints it).
   - Decimal commas in `charge_kg`: 3,083 rows, **all Lyon** rows of `parc_equipements.csv`. `to_number` handles them.
   - Shared initials: 50 employees share theirs, but among **Lyon technicians**, the only ones who sign with initials, it is still the two pairs LMA and DDE. Say both.
6. **Knowledge that left.** `data/documents/garanties_fabricants.md`: the Inoxa portal credentials stayed with an employee who left in 2024. Count leavers in the last two years from `rh/salaries.csv` (measured: 10).
   One line for `docs/pitch-and-video.md` jury questions: hand it to package U, do not edit that file yourself.

## Done when
- [ ] Each figure printed by `hidden_findings.py`, quoted with its section in `docs/key-figures.md`
- [ ] "Do not use" holds the €1.9M and the raw preventive ratio
- [ ] Journal line in `ORCHESTRATION.md` (on a merge conflict there, keep both lines)
