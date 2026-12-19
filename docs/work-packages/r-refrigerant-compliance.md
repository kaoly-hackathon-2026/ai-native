# R · Refrigerant compliance: the leak checks nobody sells

**Folders**: `scripts/audit_losses.py` (section 9 only), `lib/engine/suggestion.ts`, `tests/engine/`, `docs/key-figures.md` (section "Warranties and checks" only)
**Branch**: `fix/leak-check-rule` · **Needs**: nothing · **Slot**: 30 min · **After the 14:00 freeze**: the script and figures freely; the app change only with Lenny's OK

## Why
`audit_losses.py` section 9 checks every machine once a year. The QHSE memo (`data/documents/memo_fluides_frigorigenes_2026.md`) says **every 6 months above 50 t CO₂e**.
So we under-count both the market and the checks Brévane owes its own contract customers.

## To do
1. **Section 9 of `audit_losses.py`**: due every 12 months between 5 and 50 t, every 6 months above 50 t. A machine is late when its last check (`mixed_date`) is older than its period, or missing.
   Print: machines subject, without an active contract, the yearly amount at the rate card (€145 Paris, €135 Lyon, twice a year above 50 t), and contract machines that are late.
   Measured at 15:05, to confirm by running the script: **5,424 subject, 4,112 without a contract, €658,845 a year at most, 302 contract machines late** (was 3,495 / €501k / 256).
2. **R404A above 40 t CO₂e**: count them (measured: **1,117**). The ban on refilling them with new R404A comes from the EU F-gas regulation, **not from Brévane's memo**: write it that way, with the regulation as the source, and check the article before quoting it.
3. **Lyon caveat**: the charge is missing on 37% of Lyon fluorinated machines (`audit_losses.py` prints it). So the real figure is higher and unknown: say "at least".
4. **`docs/key-figures.md`**, "Warranties and checks": replace the €501k line; add the 302 late contract checks (a legal and contractual risk, not a gain) and the 1,117 R404A machines (a pipeline of replacement quotes, no amount).
5. **Only with Lenny's OK** (filmed screen): in `lib/engine/suggestion.ts`, a machine above 50 t is due after 6 months, not 12. Update its test. Same threshold as the script.

## Done when
- [ ] The script prints the figures above and `docs/key-figures.md` quotes it as the source
- [ ] €658,845 is called a ceiling, never a gain. The R404A rule names its regulation
- [ ] `npm test` green if the engine changed
- [ ] Journal line in `ORCHESTRATION.md` (on a merge conflict there, keep both lines)
