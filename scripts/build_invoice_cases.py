"""Draws 300 real invoiced visits to test the engine against what Brévane actually billed (tests/engine/invoice-cases.json).

Run: uv run --with pandas python -W ignore scripts/build_invoice_cases.py
Both branches, every plan, a fixed seed. Each case carries what the engine needs (visit, time on site, parts logged,
machine) and the real invoice. No case is ever dropped because the engine disagrees: gaps are explained in the test.
"""
import contextlib
import io
import json
import runpy
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SEED, PER_BRANCH = 2026, 150
VISIT = {"depannage": "breakdown", "revisite": "return", "preventive": "preventive", "controle_etancheite": "leak_check",
         "installation": "installation", "visite_devis": "quote_visit"}
OUTCOME = {"resolu": "resolved", "piece_a_commander": "part_needed", "non_resolu": "unresolved", "devis_a_faire": "quote_needed"}

with contextlib.redirect_stdout(io.StringIO()):
    audit = runpy.run_path(str(ROOT / "scripts" / "audit_losses.py"))
I, parts = audit["I"], audit["parts"]
known_machines = {m["id"] for m in json.loads((ROOT / "app-data" / "machines.json").read_text())}

billed = I[I.facture.notna() & I.statut.isin(["terminee", "client_absent"])]
# Same number of cases per plan where possible, the rest without a contract: every plan is tested, not only the common one.
drawn = []
for site in ("Paris", "Lyon"):
    pool = billed[billed.site.eq(site)]
    quota = PER_BRANCH // 5
    taken = [g.sample(min(len(g), quota), random_state=SEED) for f, g in pool.groupby("formule") if f != "hors"]
    rest = PER_BRANCH - sum(len(t) for t in taken)
    taken.append(pool[pool.formule.eq("hors")].sample(rest, random_state=SEED))
    drawn.append(pd.concat(taken))
cases = pd.concat(drawn).sort_values("id")

used = parts.groupby("intervention_id").apply(lambda g: [dict(ref=r, quantity=float(q)) for r, q in zip(g.ref_piece, g.q)], include_groups=False)
out = [dict(
    id=v.id, customerId=v.client, branch=v.site, date=v.date.strftime("%Y-%m-%d"), type=VISIT[v.type],
    outcome="customer_absent" if v.statut == "client_absent" else OUTCOME.get(v.resultat, "resolved"),
    durationMin=int(v.duree) if pd.notna(v.duree) else None,
    machineId=v.appareil if v.appareil in known_machines else None,
    parts=used.get(v.id, []), plan=v.formule, invoiced=round(float(v.facture), 2),
) for v in cases.itertuples()]
(ROOT / "tests" / "engine" / "invoice-cases.json").write_text("[\n" + ",\n".join(json.dumps(c, ensure_ascii=False) for c in out) + "\n]\n")
print(f"{len(out)} cases:", cases.groupby(["site", "formule"]).size().to_dict())
