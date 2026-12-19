# S · The waiting part is often already in the company

**Folders**: `scripts/hidden_findings.py` (section 1 only), `lib/planning/stock.ts`, `tests/planning/`, `docs/key-figures.md` (section "Routes and parts" only)
**Branch**: `feat/parts-in-vans` · **Needs**: nothing · **Slot**: 30 min · **After the 14:00 freeze**: the script and figures freely; the app change only with Lenny's OK

## Why
43 visits of 1-5 December are "waiting for a part", 17 of them P1. We already show that 17 can be served from a warehouse (`releasableReturns`, same rule as `hidden_findings.py`).
The vans are not counted yet. In raw stock: 15 have the part in their own warehouse, 7 only in the other branch's, 9 only in another technician's van, 12 nowhere.
The raw figures double-count: one unit serves one visit, and returns already scheduled are served first.

## To do
1. **`hidden_findings.py` section 1**: add a third place after the two warehouses, **another technician's van of the same branch**, under the same rule (one unit once, scheduled returns first, P1 first).
   Only take from a van what is **above its kit target** (`stock_vehicules.csv`, `quantite_cible_kit`): otherwise we unblock one visit and break another van's kit.
   Print: same branch, other branch, another van, nowhere, and how many are P1.
2. **`docs/key-figures.md`**, "Routes and parts": replace "17 of 43" by the new total split by place, with the rule written out. Never quote 31 of 43: that is the raw, double-counted figure.
3. **Only with Lenny's OK**: `releasableReturns` in `lib/planning/stock.ts` gets the same third tier (`vanStock`, above kit target), with a test that the script and the function agree on 1 December.
   In the activity view the line already exists; only its count and the "from" wording change: "In Karim's van (E065)". Nothing moves by itself.

## Done when
- [ ] Script and function give the same count, and `docs/key-figures.md` quotes the script
- [ ] No van goes below its kit target in the calculation
- [ ] `npm test` green if `lib/` changed
- [ ] Journal line in `ORCHESTRATION.md` (on a merge conflict there, keep both lines)
