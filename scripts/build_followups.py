"""Collects the facts behind the office drafts and Marion's Monday message (app-data/followups.json).

Run: uv run --with pandas python -W ignore scripts/build_followups.py
Reuses the tables and rules of audit_losses.py and audit_levers.py, so the totals are the same.
Only facts go out: amounts, dates, counts. The sentences are written by lib/followups from these facts.
"""
import contextlib
import io
import json
import re
import unicodedata
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from audit_levers import *  # noqa: F403

OUT = Path(__file__).resolve().parent.parent / "app-data" / "followups.json"
BRANCH = {"Gennevilliers": "Paris", "Vénissieux": "Lyon"}
PLAN = {"Essentiel": "Essentiel", "Confort": "Confort", "Premium": "Premium"}
QUOTE_WAIT_DAYS = 7  # a quote sent less than a week ago is not chased yet
# Customers write to compta@ with the same few sentences: each is translated once, by hand, for the jury.
DISPUTE_ENGLISH = {
    "Encore une facture de déplacement alors qu'on a un contrat. Merci de corriger.":
        "Another travel invoice even though we have a contract. Please correct it.",
    "Bonjour, je ne comprends pas cette facture, notre contrat couvre la main d'œuvre.":
        "Hello, I don't understand this invoice, our contract covers labour.",
    **{f"Bonjour, nous sommes sous contrat {p}, le déplacement et la main d'oeuvre sont inclus. Merci de nous envoyer un avoir.":
       f"Hello, we have {'an' if p == 'Essentiel' else 'a'} {p} contract, travel and labour are included. Please send us a credit note." for p in PLAN},
}


def iso(d):
    return None if pd.isna(d) else d.strftime("%Y-%m-%d")


def simplify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


def money(x):
    return round(float(x), 2)


# ---------- Overdue invoices ----------
# Same rows and order as F in audit_losses.py, with the invoice number added.
numbers = pd.concat([fi.numero, fl["N° pièce"]], ignore_index=True)
reminders = pd.to_numeric(pd.concat([fi.nb_relances, fl.Relances], ignore_index=True), errors="coerce").fillna(0).astype(int)
overdue = F[F.regle.isna() & (F.ech < EXPORT)].copy()
overdue["number"], overdue["reminders"] = numbers[overdue.index], reminders[overdue.index]
# Some Sage invoices carry no customer code: the contract gives it, otherwise the name when only one account has it.
empty = pd.Series("", index=fl.index)
contract_of = pd.concat([fi.contrat_id, empty], ignore_index=True)[overdue.index].map(contracts.client_ref)
accounts = read_export("crm/clients_idf_sellsy.csv").groupby("raison_sociale").id_client.apply(list)
by_name = pd.concat([fi.client_libelle, empty], ignore_index=True)[overdue.index].map(lambda n: accounts[n][0] if len(accounts.get(n, [])) == 1 else None)
overdue["client"] = overdue.client.where(overdue.client.ne(""), contract_of.fillna(by_name))

# A dispute is a customer's email to compta@ about one invoice. It stays open while the invoice is unpaid.
disputes = {}
for mail in pd.read_json(D / "messagerie/courriels.jsonl", lines=True).itertuples():
    found = re.match(r"Facture (\S+) — erreur", mail.objet)
    if found and not mail.de.endswith("@brevane-fc.fr"):
        disputes[found.group(1)] = dict(on=mail.date.strftime("%Y-%m-%d"), french=mail.corps.strip(), english=DISPUTE_ENGLISH.get(mail.corps.strip()))

# Chains: a group name shared by several Sellsy accounts. Lyon has no group column: its account names start with the group name.
ci, cl = read_export("crm/clients_idf_sellsy.csv"), read_export("crm/clients_lyon_ebp.csv", lyon=True)
groups = ci.enseigne_groupe[ci.enseigne_groupe.ne("")].value_counts()
groups = {simplify(g): g for g in groups[groups > 1].index}
chain = {code: g if simplify(g) in groups else None for code, g in zip(ci.id_client, ci.enseigne_groupe)}
for code, name in zip(cl["Code"], cl["Nom"]):
    chain[code] = next((g for key, g in groups.items() if simplify(name).startswith(key)), None)

invoices = [dict(number=r.number, branch=r.site, customerId=r.client if isinstance(r.client, str) else None, nature=r.nature, jobId=r.inter or None, issuedOn=iso(r.date), dueOn=iso(r.ech),
                 exclVat=money(r.ht), inclVat=money(r.ttc), reminders=int(r.reminders), chain=chain.get(r.client), dispute=disputes.get(r.number))
            for r in overdue.sort_values("ttc", ascending=False).itertuples()]

# ---------- Credit notes ----------
# Contract customers billed for travel, labour or parts their contract includes: audit_losses.py, section 2.
# Only the visit goes out: lib/followups computes what was owed with calculateInvoice, and the credit is the difference.
VISIT = {"depannage": "breakdown", "revisite": "return", "preventive": "preventive", "controle_etancheite": "leak_check",
         "installation": "installation", "visite_devis": "quote_visit"}
OUTCOME = {"resolu": "resolved", "piece_a_commander": "part_needed", "non_resolu": "unresolved", "devis_a_faire": "quote_needed"}
overcharged = I[I.facture.notna() & I.formule.isin(["Essentiel", "Confort", "Premium"]) & (I.facture > I.du + 1)]
billed_visits = F[F.inter.ne("")].assign(number=numbers).drop_duplicates("inter").set_index("inter")
used = parts.groupby("intervention_id").apply(lambda g: [dict(ref=r, quantity=float(q)) for r, q in zip(g.ref_piece, g.q)], include_groups=False)
dispute_mail = {}
for mail in pd.read_json(D / "messagerie/courriels.jsonl", lines=True).itertuples():
    found = re.match(r"Facture (\S+) — erreur", mail.objet)
    if found and not mail.de.endswith("@brevane-fc.fr"):
        dispute_mail[found.group(1)] = dict(on=mail.date.strftime("%Y-%m-%d"), subject=mail.objet)
credit_notes = []
for v in overcharged.sort_values("date").itertuples():
    bill = billed_visits.loc[v.id]
    credit_notes.append(dict(
        invoice=bill.number, branch=v.site, customerId=v.client, visitId=v.id, date=iso(v.date), type=VISIT[v.type],
        outcome="customer_absent" if v.statut == "client_absent" else OUTCOME.get(v.resultat, "resolved"),
        durationMin=int(v.duree) if pd.notna(v.duree) else None, machineId=v.appareil, parts=used.get(v.id, []),
        invoicedExclVat=money(v.facture), paid=pd.notna(bill.regle), dispute=dispute_mail.get(bill.number)))

# ---------- Unanswered quotes ----------
sent = pd.to_datetime(q.date_envoi.replace("", None))
waiting = q[q.statut.eq("en_attente") & (sent <= EXPORT - pd.Timedelta(days=QUOTE_WAIT_DAYS))]
quotes = [dict(id=r.devis_id, branch=BRANCH[r.agence], customerId=r.client_ref, requestedOn=r.date_demande, sentOn=r.date_envoi, subject=r.objet,
               origin=r.origine, exclVat=money(r.m), jobId=r.intervention_liee or None)
          for r in waiting.sort_values("m", ascending=False).itertuples()]

# ---------- Contracts ----------
# Express renewal: the contract ends unless the customer signs. Same selection as audit_losses.py, section 6.
ending = x[(x.echeance >= EXPORT) & (x.echeance <= EXPORT + pd.Timedelta(days=90))]
visits = I[I.statut.eq("terminee")]
contract_rows = [dict(id=i, kind="ending", branch="Paris" if i.startswith("CT-IDF") else "Lyon", customerId=r.client_ref, plan=r.formule, machines=int(r.nb_equipements),
                      yearlyPrice=money(r.prix), endsOn=iso(r.echeance - pd.Timedelta(days=1)), visitsSince=0, billedSince=0.0)
                 for i, r in ending.sort_values("prix", ascending=False).iterrows()]
# Lapsed, no other active contract, still serviced in the last six months: same selection as audit_levers.py, section E.
for i, r in still_active.sort_values("prix", ascending=False).iterrows():
    after = visits[visits.client.eq(r.client_ref) & (visits.date > r.fin)]
    contract_rows.append(dict(id=i, kind="lapsed", branch="Paris" if i.startswith("CT-IDF") else "Lyon", customerId=r.client_ref, plan=r.formule,
                              machines=int(r.nb_equipements), yearlyPrice=money(r.prix), endsOn=iso(r.fin), visitsSince=len(after), billedSince=money(after.facture.sum())))

# ---------- Monday message ----------
# Finished work never billed, last 12 closed months: audit_levers.py, section H.
by_branch = n12.groupby("site").du.sum()
never_billed = dict(paris=money(by_branch.get("Paris", 0)), lyon=money(by_branch.get("Lyon", 0)), forgottenParts=money(p12 + p12b),
                    total=money(n12.du.sum() + p12 + p12b), from_=iso(D12), to=iso(CUTOFF))
never_billed["from"] = never_billed.pop("from_")


def last_number(series, prefix):
    """The highest invoice number of a series, so that an imported file continues it."""
    return series[series.str.startswith(prefix)].max()


facts = dict(
    exportedOn=iso(EXPORT),
    invoices=invoices,
    quotes=quotes,
    contracts=contract_rows,
    creditNotes=credit_notes,
    neverBilled=never_billed,
    lastInvoiceNumber=dict(Paris=last_number(fi.numero, "FA2026-"), Lyon=last_number(fl["N° pièce"], "LY-F2026-")),
)
OUT.write_text(json.dumps(facts, ensure_ascii=False, separators=(",", ":"), allow_nan=False), encoding="utf-8")

print(f"Overdue: {len(invoices)} invoices, {overdue.ttc.sum():,.2f} € incl. VAT; never chased {overdue.ttc[overdue.reminders.eq(0)].sum():,.2f} € over {overdue.reminders.eq(0).sum()}")
print(f"Open disputes on overdue invoices: {sum(1 for i in invoices if i['dispute'])}; chain invoices: {sum(1 for i in invoices if i['chain'])}")
print(f"Quotes waiting for an answer for {QUOTE_WAIT_DAYS}+ days: {len(quotes)}, {waiting.m.sum():,.0f} € excl. VAT")
print(f"Contracts ending within 90 days: {len(ending)}, {ending.prix.sum():,.0f} €/year; lapsed and still serviced: {len(still_active)}, {still_active.prix.sum():,.0f} €/year")
print(f"Never billed, {never_billed['from']} to {never_billed['to']}: {never_billed['total']:,.0f} €")
excess = overcharged.facture - overcharged.du
print(f"Credit notes owed to contract customers: {len(credit_notes)} invoices, {excess.sum():,.2f} € excl. VAT "
      f"(Lyon {int(overcharged.site.eq('Lyon').sum())}, Paris {int(overcharged.site.eq('Paris').sum())}); "
      f"with a dispute email {sum(1 for c in credit_notes if c['dispute'])}; unpaid {sum(1 for c in credit_notes if not c['paid'])}")
print(f"Credit notes Brévane issued in its exports: {int((F.ht < 0).sum())}")
big = overdue[overdue.nature.isin(["installation", "acompte"])]
# The invoices the office chases: no disputing customer, no chain, no credit note (same split as lib/followups/drafts.ts).
disputing = {i["customerId"] for i in invoices if i["dispute"] and i["customerId"]}
credited = {c["invoice"] for c in credit_notes}
chased = [i for i in invoices if not i["dispute"] and i["customerId"] not in disputing and not i["chain"] and i["number"] not in credited]
large = [i for i in chased if i["nature"] in ("installation", "acompte")]
print(f"Reminders to approve: {len(chased)}, {sum(i['inclVat'] for i in chased):,.2f} €; installation and deposit among them: {len(large)}, "
      f"{sum(i['inclVat'] for i in large):,.2f} € ({sum(i['inclVat'] for i in large)/sum(i['inclVat'] for i in chased):.0%}), never chased {sum(1 for i in large if i['reminders'] == 0)}, "
      f"{sum(i['inclVat'] for i in large if i['reminders'] == 0):,.2f} €")
print(f"Installation and deposit invoices overdue: {len(big)}, {big.ttc.sum():,.2f} € incl. VAT = {big.ttc.sum()/overdue.ttc.sum():.1%} of overdue; "
      f"never chased {int(big.reminders.eq(0).sum())}, {big.ttc[big.reminders.eq(0)].sum():,.2f} €")
print(f"{OUT.name}: {OUT.stat().st_size/1e6:.2f} MB")
