# U · The road to €1M, in a script

**Folders**: new `scripts/bridge_to_million.py`, `docs/key-figures.md` (section 3 "Company context" only), `docs/pitch-and-video.md`, `README.md` (the €590k paragraph only), `docs/product-spec.md` (the "€1M a year" row only)
**Branch**: `docs/bridge-to-million` · **Needs**: nothing to start; rebase on R and T before merging, and merge last · **Slot**: 40 min · **No app change**

## Why
Marion wants about €1M better result a year. We say "€185k proven, about €590k with cautious assumptions", but **no script produces the €590k**.
A jury agent that inspects the repo will look for it. And the new levers (R, T) may close the gap, but only as profit, not as revenue or cash.

## To do
1. **`scripts/bridge_to_million.py`** imports `audit_levers.py` like the other scripts and prints one line per lever: name, measured base, assumption (`HYP_*`, named at the top), **profit** a year, proven or estimated.
   Rebuild the €590k first from the levers the docs already cite. If it cannot be rebuilt, say so and replace it with what the script gives.
2. **Levers and their honest limits**, measured at 15:05:
   - Work never billed: **€185k**, proven (`audit_levers.py` H).
   - Leak checks without a contract: at most €659k of revenue (package R). A check takes 47 min median, at €28.8 an hour of technician cost; offered only when a technician is already in the street. Profit = conversion × (price − time). Conversion is an assumption.
   - Lapsed express contracts: about €127k a year lapse (package T). Contracts keep about 74% after visits and parts (`audit_levers.py` C). Profit = share saved × 74%.
   - Quotes sent within 2 days: 44% signed vs 32-25% later, last 12 months. If every quote had the 0-2 day rate: **€3.05M more signed**. A correlation, and works carry a margin we do not know: state it as an assumption, and cap it hard.
   - **Not result**: overdue invoices (€804k is cash, once), parts unblocked and return visits (time, not cash). List them apart, under "cash in the first half", which Me Dorval asks for.
3. **The answer we give**, whatever the script prints: proven, cautious, and with the new levers. Only write "we reach €1M" if the cautious column does. Otherwise: "€X proven, €Y with named assumptions, here is what has to be true for the million".
4. Update the €590k everywhere it appears (`README.md`, `docs/key-figures.md` section 3, `docs/pitch-and-video.md` "And the €1M?", `docs/product-spec.md`). Add T's Inoxa line to the jury questions.
5. Tell package J (video) the new figure before they record the voice-over, and Lenny if the Monday message or the commercial slide quotes it.

## Done when
- [ ] Every euro in the €1M answer is printed by `bridge_to_million.py`, each assumption named and given its value
- [ ] Profit, revenue and cash are never added together
- [ ] The figure is the same in the README, key figures, the pitch and the product spec
- [ ] Journal line in `ORCHESTRATION.md` (on a merge conflict there, keep both lines)
