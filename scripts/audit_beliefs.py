"""What the company believes, against what its own exports say (app-data/beliefs.json).

Run: uv run --with pandas python -W ignore scripts/audit_beliefs.py
One line per belief: who said it, the interview it comes from, the figure the exports give, and whether it holds.
Reuses the tables and rules of audit_losses.py and audit_levers.py, so the figures are the same.
Only facts go out: the sentences on screen are written by lib/followups from these numbers.
"""
import contextlib
import io
import json
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from audit_levers import *  # noqa: F403

OUT = Path(__file__).resolve().parent.parent / "app-data" / "beliefs.json"
CONTEXT = "data/context-en/entretiens/"
beliefs = []


def belief(id, who, file, quote, holds, **figures):
    assert quote.lower() in (D.parent / CONTEXT / file).read_text(encoding="utf-8").lower(), f"quote not found in {file}"
    beliefs.append(dict(id=id, who=who, source=CONTEXT + file, quote=quote, holds=holds, **figures))


# 1. "We bill everything we do": finished billable work with no invoice six weeks later, last 12 closed months (audit_levers.py, H).
belief("bill_everything", "President", "01_presidente.md", "I'm sure we bill everything we do.", False,
       visits=int(len(n12)), exclVat=round(float(n12.du.sum() + p12 + p12b), 2))

# 2. "Our DSO is around 50 days": unpaid invoices on 1 Dec 2026 over the last 12 months of invoicing, both incl. VAT.
unpaid = F[F.regle.isna() & (F.date < EXPORT)]
billed12 = F[(F.date >= YEAR_AGO) & (F.date < EXPORT)]
dso = unpaid.ttc.sum() / billed12.ttc.sum() * 365
belief("dso", "CFO", "02_daf.md", "Our DSO is around 50 days.", bool(dso <= 55), days=round(float(dso)))

# 3. "9 breakdowns out of 10 fixed on the first visit": completed breakdown visits marked resolved (audit_losses.py, 4).
fixed = I[done & dep].groupby("site").resultat.apply(lambda s: (s == "resolu").mean())
belief("first_visit", "Paris dispatcher", "06_planificateur_idf.md", "On the first visit we fix 9 breakdowns out of 10.", bool(fixed.min() >= .85),
       paris=round(float(fixed["Paris"]) * 100), lyon=round(float(fixed["Lyon"]) * 100))

# 4. "Half as many return visits as Paris": completed return visits per completed breakdown visit, last 12 months.
year = I[done & (I.date >= YEAR_AGO) & (I.date < EXPORT)]
per_breakdown = year[year.type.eq("revisite")].groupby("site").size() / year[year.type.eq("depannage")].groupby("site").size()
belief("lyon_returns", "Lyon branch director", "15_directeur_agence_lyon.md", "We have half as many return visits as Paris, our guys know their customers.",
       bool(per_breakdown["Lyon"] <= per_breakdown["Paris"] * .6),
       lyonPer100=round(float(per_breakdown["Lyon"]) * 100), parisPer100=round(float(per_breakdown["Paris"]) * 100))

# 5. "We miss half of the warranties": eligible parts never claimed from the manufacturer (audit_losses.py, 5).
belief("warranties", "Warranty buyer", "10_acheteuse_garanties.md", "I feel like we miss half of them.", bool(len(missed) / len(elig) <= .55),
       missed=int(len(missed)), eligible=int(len(elig)), percent=round(len(missed) / len(elig) * 100))

# 6. "I follow up on the large amounts first": share of overdue invoices with no reminder, large vs small.
large, small = late[late.ttc > 5000], late[late.ttc <= 300]
belief("large_first", "Collections officer", "11_chargee_recouvrement.md", "I follow up on the large amounts first.",
       bool(large.rel.eq(0).mean() < small.rel.eq(0).mean() - .1),
       largeNeverChasedPercent=round(float(large.rel.eq(0).mean()) * 100), largeCount=int(len(large)),
       smallNeverChasedPercent=round(float(small.rel.eq(0).mean()) * 100))

# 7. "We sometimes bill the call-out fee to Confort customers": invoices above what the contract allows (audit_losses.py, 2).
over = I[I.facture.notna() & I.formule.isin(["Essentiel", "Confort", "Premium"]) & (I.facture > I.du + 1)]
lyon_over = over[over.site.eq("Lyon")]
belief("contract_fees", "Lyon dispatcher", "07_planificatrice_lyon.md", "We sometimes bill the call-out fee to Confort customers and they complain.", False,
       lyonInvoices=int(len(lyon_over)), allInvoices=int(len(over)), exclVat=round(float((over.facture - over.du).sum()), 2), creditNotesIssued=int((F.ht < 0).sum()))

OUT.write_text(json.dumps(beliefs, ensure_ascii=False, indent=1), encoding="utf-8")
for b in beliefs:
    figures = {k: v for k, v in b.items() if k not in ("id", "who", "source", "quote", "holds")}
    print(f"{'HOLDS ' if b['holds'] else 'WRONG '} {b['who']:22s} \"{b['quote']}\"  ({b['source'].rsplit('/', 1)[1]})  exports: {figures}")
