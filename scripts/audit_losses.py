"""Measures where Brévane loses money, straight from the raw exports.

Run: uv run --with pandas python -W ignore scripts/audit_losses.py
Every rule comes from a document in data/documents/ (named in the comments).
Amounts exclude VAT and cover 1 Dec 2024 - 30 Nov 2026 (24 months) unless stated otherwise.
Column names mirror the French exports on purpose, so each line can be checked against the source.
"""
from pathlib import Path

import numpy as np
import pandas as pd

D = Path(__file__).resolve().parent.parent / "data"
EXPORT = pd.Timestamp("2026-12-01")
CUTOFF = EXPORT - pd.Timedelta(days=42)  # never invoiced after six weeks (conditions_contrats)
CONSUMABLES = {"FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"}  # garanties_fabricants
WARRANTY_MONTHS = {"Polarys": 24, "Glacéo": 24, "Vulcane": 24, "Frigonord": 12, "Thermaline": 12, "Inoxa": 12, "Kalda": 12}
GWP = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397, "R290": 3, "R744": 1}  # memo_fluides


def read_export(f, lyon=False):
    return pd.read_csv(D / f, dtype=str, keep_default_na=False,
                       sep=";" if lyon else ",", encoding="utf-8-sig")


def to_number(s):
    return pd.to_numeric(s.str.replace(r"[\s\u00a0\u202f]", "", regex=True).str.replace(",", "."), errors="coerce")


def french_date(s):
    return pd.to_datetime(s, dayfirst=True, format="mixed", errors="coerce")


def mixed_date(s):
    """The equipment file mixes YYYY-MM-DD and DD/MM/YY(YY): parse each format explicitly."""
    iso = pd.to_datetime(s, format="%Y-%m-%d", errors="coerce")
    return iso.fillna(pd.to_datetime(s, format="%d/%m/%Y", errors="coerce")).fillna(pd.to_datetime(s, format="%d/%m/%y", errors="coerce"))


def lyon_minutes(s):
    hm = s.str.extract(r"^(\d+)h(\d*)$")
    return (pd.to_numeric(hm[0]) * 60 + pd.to_numeric(hm[1].replace("", "0"))).fillna(pd.to_numeric(s, errors="coerce"))


def title(t):
    print(f"\n=== {t} ===")


# ---------- Load and normalise ----------
machines = read_export("parc/parc_equipements.csv").set_index("equipement_id")
contracts = read_export("contrats/contrats_maintenance.csv").set_index("contrat_id")
contracts["debut"] = pd.to_datetime(contracts.date_debut)
contracts["fin"] = pd.to_datetime(contracts.date_fin.replace("", None)).fillna(pd.Timestamp("2100-01-01"))
contracts["prix"] = contracts.prix_annuel_ht.astype(float)

a = read_export("interventions/interventions_idf.csv")
idf = pd.DataFrame({
    "id": a.intervention_id, "site": "Paris", "client": a.client_ref, "appareil": a.equipement_id,
    "type": a.type, "date": pd.to_datetime(a.debut_intervention, errors="coerce"),
    "demande": pd.to_datetime(a.date_demande), "duree": pd.to_numeric(a.duree_sur_site_min, errors="coerce"),
    "trajet": pd.to_numeric(a.trajet_min, errors="coerce"),
    "statut": a.statut, "resultat": a.resultat, "texte": a.compte_rendu, "rapport": a.rapport,
    "origine": a.intervention_origine, "tech": a.technicien, "panne": a.code_panne})
b = read_export("interventions/interventions_lyon.csv", lyon=True)
TYPES = {"DEP": "depannage", "RETOUR": "revisite", "CTRL FLUIDE": "controle_etancheite", "PREV": "preventive",
         "INSTAL": "installation", "VISITE": "visite_devis"}
lyon = pd.DataFrame({
    "id": b["N° bon"], "site": "Lyon", "client": b["Code client"],
    "appareil": b["Matériel"].where(b["Matériel"].str.startswith("EQ-"), ""), "type": b.Type.map(TYPES),
    "date": french_date(b["Date interv"]), "demande": french_date(b["Date demande"]), "duree": lyon_minutes(b["Durée"]),
    "statut": b.Etat.map({"TERMINEE": "terminee", "CLIENT ABSENT": "client_absent", "ANNULEE": "annulee"}),
    "resultat": b["Résultat"].str.replace(" ", "_"), "texte": b.Observations, "rapport": "papier",
    "origine": "", "tech": b.Tech, "saisie": french_date(b["Saisi le"])})
I = pd.concat([idf, lyon], ignore_index=True)
print("Duplicate rows:", int(I.id.duplicated().sum()), "of which strictly identical:", int(I.duplicated().sum()))
I = I.drop_duplicates("id").reset_index(drop=True)  # a job typed twice is only owed once

# Coverage: the machine's contract, active on the day of the visit.
I["contrat"] = I.appareil.map(machines.contrat_id).fillna("")
for c in ("debut", "fin", "formule"):
    I[c] = I.contrat.map(contracts[c])
covered = I.debut.notna() & (I.debut <= I.date) & (I.date <= I.fin)
I["formule"] = I.formule.where(covered, "hors")
# Conservative: unidentified machine at a customer with an active contract that day => left out of the losses.
active_by_customer = contracts.groupby("client_ref")[["debut", "fin"]].apply(lambda g: list(zip(g.debut, g.fin)))
no_machine = I.appareil.eq("")
I.loc[no_machine, "formule"] = [
    "inconnu" if any(d <= j <= f for d, f in active_by_customer.get(c, [])) else "hors"
    for c, j in zip(I.client[no_machine], I.date[no_machine])]

cat = read_export("stock/catalogue_pieces.csv").set_index("ref")
parts = read_export("interventions/pieces_utilisees.csv")
parts["q"] = parts.quantite.astype(float)
parts["vente"] = parts.q * parts.ref_piece.map(cat.prix_vente_ht.astype(float))
I["pieces_ht"] = I.id.map(parts.groupby("intervention_id").vente.sum()).fillna(0)

fi = read_export("finance/factures_idf_sage.csv")
fl = read_export("finance/factures_lyon_ebp.csv", lyon=True)
F = pd.concat([
    pd.DataFrame({"site": "Paris", "client": fi.client_ref, "nature": fi.nature, "inter": fi.intervention_id,
                  "ht": fi.montant_ht.astype(float), "ttc": fi.montant_ttc.astype(float), "date": pd.to_datetime(fi.date_facture),
                  "ech": pd.to_datetime(fi.date_echeance), "regle": pd.to_datetime(fi.date_reglement.replace("", None))}),
    pd.DataFrame({"site": "Lyon", "client": fl["Code client"], "nature": fl.Nature.str.lower(), "inter": fl["Réf. bon"],
                  "ht": to_number(fl["Total HT"]), "ttc": to_number(fl["Total TTC"]), "date": french_date(fl.Date),
                  "ech": french_date(fl["Echéance"]), "regle": french_date(fl["Réglée le"].replace("", None))})], ignore_index=True)
linked = F[F.inter.ne("")].set_index("inter")
I["facture"] = I.id.map(linked.ht)
I["date_facture"] = I.id.map(linked.date)

# ---------- 1. Amount owed under the rate card and the contract ----------
paris = I.site.eq("Paris")
trajet = np.where(paris, 79, 69)
rate = np.where(paris, 92, 86)
mo = np.maximum(np.ceil(I.duree.fillna(60) / 30) * 0.5, 1) * rate
dep, rev = I.type.eq("depannage"), I.type.eq("revisite")
uncovered, essential, comfort = (I.formule.eq(x) for x in ("hors", "Essentiel", "Confort"))
due = pd.Series(0.0, index=I.index)
done = I.statut.eq("terminee")
due[done & dep & uncovered] = (trajet + mo + I.pieces_ht)[done & dep & uncovered]
due[done & dep & essential] = (mo + I.pieces_ht)[done & dep & essential]
due[done & dep & comfort] = I.pieces_ht[done & dep & comfort]
due[done & rev & uncovered] = (mo + I.pieces_ht)[done & rev & uncovered]
due[done & rev & (essential | comfort)] = I.pieces_ht[done & rev & (essential | comfort)]
due[done & I.type.eq("controle_etancheite") & uncovered] = np.where(paris, 145, 135)[done & I.type.eq("controle_etancheite") & uncovered]
due[I.statut.eq("client_absent") & dep & uncovered] = trajet[I.statut.eq("client_absent") & dep & uncovered]
I["du"] = due

title("1. Billable visits never invoiced (older than 6 weeks)")
gap = I[(I.du > 0) & I.facture.isna() & (I.date < CUTOFF)]
base = I[(I.du > 0) & (I.date < CUTOFF)]
print(gap.groupby(["site", "type", "statut"]).du.agg(["size", "sum"]).round(0))
for s in ("Paris", "Lyon"):
    t, x = gap[gap.site.eq(s)], base[base.site.eq(s)]
    print(f"{s}: {len(t)} / {len(x)} = {len(t)/len(x):.1%}, {t.du.sum():,.0f} €")
print(f"GROSS TOTAL {gap.du.sum():,.0f} € over ~22.5 months")
# EBP sometimes loses the job reference: discount Lyon invoices without a reference that could match.
orphans = F[F.site.eq("Lyon") & F.nature.eq("intervention") & F.inter.eq("")]
print("Lyon visit invoices without a job reference:", len(orphans), f"{orphans.ht.sum():,.0f} €")
taken, matched, exact = set(), [], 0
by_customer = {c: g for c, g in orphans.groupby("client")}
for k, r in gap[gap.site.eq("Lyon")].sort_values("date").iterrows():
    g = by_customer.get(r.client)
    if g is None:
        continue
    g = g[~g.index.isin(taken) & (g.date >= r.date) & (g.date <= r.date + pd.Timedelta(days=75))]
    if len(g):
        taken.add((g.ht - r.du).abs().idxmin()); matched.append(k)
        exact += (g.ht - r.du).abs().min() < 1
net = gap.drop(matched)
print("Matched on customer and date:", len(matched), "of which exact amount:", exact)
nl = net[net.site.eq("Lyon")]
print(f"NET after matching: Paris {net.du[net.site.eq('Paris')].sum():,.0f} €, Lyon {len(nl)} jobs {nl.du.sum():,.0f} €, total {net.du.sum():,.0f} €, per year {net.du.sum()/22.5*12:,.0f} €")
print("Check on the calculation (invoiced / owed, median and share exact to €1):")
v = I[I.facture.notna() & (I.du > 0)]
print(v.groupby(["site", "type", "formule"]).apply(lambda g: pd.Series({"n": len(g), "med": (g.facture/g.du).median(), "exact": ((g.facture-g.du).abs() < 1).mean()}), include_groups=False).round(2))

title("2. Wrongly billed to contract customers")
tort = I[I.facture.notna() & I.formule.isin(["Essentiel", "Confort", "Premium"]) & (I.facture > I.du + 1)]
print(tort.groupby(["site", "formule", "type"]).apply(lambda g: pd.Series({"n": len(g), "excess": (g.facture-g.du).sum()}), include_groups=False).round(0))

title("3. Visit to invoice delay (median, days)")
I["delai"] = (I.date_facture - I.date).dt.days
I["sem"] = I.date.dt.year.astype("Int64").astype(str) + "-S" + ((I.date.dt.month + 5) // 6).astype("Int64").astype(str)
print(I[I.facture.notna()].groupby(["site", "sem"]).delai.median())
print("Lyon job sheets re-keyed after (median, p90):", (lyon.saisie - lyon.date).dt.days.quantile([.5, .9]).tolist())

title("4. Fixed on the first visit")
d = I[done & dep]
print(d.groupby("site").resultat.value_counts(normalize=True).unstack().round(3))
r = I[rev & done]
print("Completed return visits:", r.groupby("site").size().to_dict(), "| mean duration", r.duree.mean().round(0), "| mean travel Paris", idf.trajet.mean().round(0))
par = d[d.resultat.eq("piece_a_commander")]
ref = par.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
print("Missing part families:", ref.str[:5].str.rstrip("-").value_counts().head(10).to_dict())
kit = set(read_export("stock/stock_vehicules.csv").ref)
print(f"Missing part not in the 2019 kit: {(~ref.dropna().isin(kit)).mean():.0%}")
top = ref.value_counts()
print("References covering 50% of the shortages:", int((top.cumsum() / top.sum() < .5).sum() + 1), "of", len(top))

title("4b. Parts fitted according to the report but missing from the parts log")
fitted = I[done & I.texte.str.contains("rempla|chang", case=False, na=False)].copy()
fitted["ref"] = fitted.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
fitted = fitted[fitted.ref.notna()]
fitted["vente"] = fitted.ref.map(cat.prix_vente_ht.astype(float))
unlogged = fitted[~fitted.id.isin(parts.intervention_id)]
fact = unlogged[unlogged.formule.isin(["hors", "Essentiel", "Confort"])]
print(f"{len(unlogged)} / {len(fitted)} jobs, billable part in {len(fact)} worth {fact.vente.sum():,.0f} €", unlogged.groupby("site").size().to_dict())
not_billed = unlogged[unlogged.id.isin(net.id)]
on_invoice = fact[fact.facture.notna()]
print(f"Job invoiced without the part: {((on_invoice.facture - on_invoice.du).abs() < 1).sum()} / {len(on_invoice)}, {on_invoice.vente[(on_invoice.facture - on_invoice.du).abs() < 1].sum():,.0f} € ; invoiced with the part: {((on_invoice.facture - on_invoice.du - on_invoice.vente).abs() < 1).sum()}")
print(f"Parts on jobs never invoiced (add to point 1): {len(not_billed[not_billed.id.isin(fact.id)])}, {fact.vente[fact.id.isin(net.id)].sum():,.0f} €")

title("5. Manufacturer warranties never claimed")
eqs = I.set_index("id").appareil
P = parts.copy()
P["appareil"] = P.intervention_id.map(eqs).fillna("")
P["date"] = P.intervention_id.map(I.set_index("id").date)
P["mes"] = mixed_date(P.appareil.map(machines.date_mise_en_service))
P["fab"] = P.ref_piece.map(cat.marque)
P["marque_eq"] = P.appareil.map(machines.marque)
P["fam"] = P.ref_piece.str[:5].str.rstrip("-")
P["achat"] = P.q * P.ref_piece.map(cat.prix_achat_ht.astype(float))
age = (P.date - P.mes).dt.days / 30.44
elig = P[(age >= 0) & (age <= P.marque_eq.map(WARRANTY_MONTHS)) & ~P.fam.isin(CONSUMABLES)]
gar = read_export("stock/garanties_constructeur.csv")
missed = elig[~elig.intervention_id.isin(gar.intervention_id)]
print(f"Eligible {len(elig)}, not claimed {len(missed)} ({len(missed)/len(elig):.0%}), worth {(missed.achat+65).sum():,.0f} € (part + €65)")
enc = missed[missed.date >= EXPORT - pd.Timedelta(days=60)]
print(f"Still claimable (< 60 days): {len(enc)} worth {(enc.achat+65).sum():,.0f} €")

title("6. Express-renewal contracts lapsed without a signature")
e = contracts[contracts.statut.eq("échu non renouvelé")]
print(len(e), f"contracts, {e.prix.sum():,.0f} €/year;", "active:", contracts.statut.eq("actif").sum(), f"{contracts.prix[contracts.statut.eq('actif')].sum():,.0f} €/year")
x = contracts[contracts.statut.eq("actif") & contracts.reconduction.eq("expresse")].copy()
x["base"] = pd.to_datetime(x.dernier_renouvellement.replace("", None)).fillna(x.debut)
x["echeance"] = x.base + pd.DateOffset(years=1)
pro = x[(x.echeance >= EXPORT) & (x.echeance <= EXPORT + pd.Timedelta(days=90))]
print(f"Due within 90 days: {len(pro)} worth {pro.prix.sum():,.0f} €/year")

title("7. Quotes")
q = read_export("commerce/devis.csv")
q["j"] = (pd.to_datetime(q.date_envoi.replace("", None)) - pd.to_datetime(q.date_demande)).dt.days
q["m"] = q.montant_ht.astype(float)
q["sem"] = q.date_demande.str[:4] + "-S" + ((q.date_demande.str[5:7].astype(int) + 5) // 6).astype(str)
print(q.groupby("sem").j.median().to_dict())
q["tranche"] = pd.cut(q.j, [-1, 2, 5, 10, 20, 400], labels=["0-2", "3-5", "6-10", "11-20", ">20"])
k = q[q.statut.isin(["accepte", "refuse", "sans_reponse"])]
print(k.groupby("tranche", observed=True).agg(n=("m", "size"), signed=("statut", lambda s: (s == "accepte").mean()), no_answer=("statut", lambda s: (s == "sans_reponse").mean())).round(3))
print(f"No answer: {k.m[k.statut.eq('sans_reponse')].sum():,.0f} €")

title("8. Receivables at 1 Dec 2026")
o = F[F.regle.isna()]
late = o[o.ech < EXPORT]
print(f"Unpaid {o.ttc.sum():,.0f} € incl. VAT, of which overdue {late.ttc.sum():,.0f} € ({len(late)} invoices), overdue > 90 days {late.ttc[late.ech < EXPORT - pd.Timedelta(days=90)].sum():,.0f} €")

title("9. Leak checks for customers without a contract")
# memo_fluides: a check every 12 months above 5 t CO2e, every 6 months above 50 t. Rate card: €145 Paris, €135 Lyon a check.
p = machines.copy()
p["kg"] = to_number(p.charge_kg.str.replace("kg", "", case=False))
p["t"] = p.kg * p.fluide.map(GWP) / 1000
p["dernier"] = mixed_date(p.dernier_controle_etancheite)
p["actif"] = p.contrat_id.map(contracts.statut).eq("actif")
s = p[(p.t > 5)].copy()
s["par_an"] = np.where(s.t > 50, 2, 1)
s["retard"] = ~(s.dernier >= np.where(s.t > 50, EXPORT - pd.DateOffset(months=6), EXPORT - pd.DateOffset(years=1)))
hc, sc = s[~s.actif], s[s.actif & s.retard]
tarif = np.where(hc.agence.eq("Gennevilliers"), 145, 135) * hc.par_an
print(f"Subject to checks: {len(s)}, of which above 50 t: {int(s.t.gt(50).sum())}; no active contract: {len(hc)} at {hc.client_ref.nunique()} customers, "
      f"at most {tarif.sum():,.0f} €/year at the rate card ; under contract and late: {len(sc)} {sc.agence.value_counts().to_dict()}")
fl_ = p[p.fluide.ne("") & p.fluide.isin(["R404A", "R134a", "R452A", "R449A"])]
print("Unknown charge among fluorinated units:", fl_.groupby("agence").kg.apply(lambda z: z.isna().mean()).round(3).to_dict())
# Not in the memo: EU Regulation 2024/573, Art. 13(3), bans servicing with new gas of GWP 2,500+ (R404A 3,922) at 40 t CO2e or more.
r404 = p[p.fluide.eq("R404A") & (p.t >= 40)]
print(f"R404A machines at 40 t CO2e or more: {len(r404)} at {r404.client_ref.nunique()} customers {r404.agence.value_counts().to_dict()}")

title("10. Phone")
t = read_export("telephonie/appels_aircall.csv")
t["h"] = pd.to_datetime(t.date_heure)
sav = t[t.file.str.startswith("SAV")]
lun = sav[(sav.h.dt.dayofweek == 0) & (sav.h.dt.hour.isin([8, 9]))]
print(f"After-sales calls lost {sav.decroche.eq('non').mean():.1%} ; Monday 8-10am {lun.decroche.eq('non').mean():.1%}")
m = sav[sav.decroche.eq("oui")]
print("Reason filled in:", m.motif.ne("").mean().round(3), m.motif[m.motif.ne("")].value_counts(normalize=True).round(3).to_dict())

title("11. Customers without a contract, 3+ breakdowns in 12 months")
n = I[dep & uncovered & (I.date >= EXPORT - pd.DateOffset(years=1))].groupby("client").size()
sans = set(n[n >= 3].index) - set(contracts.client_ref[contracts.statut.eq("actif")])
print(len(sans), "customers")

title("12. Preventive visits by month")
pv = I[I.type.eq("preventive") & done]
print(pv.groupby([pv.date.dt.year, pv.date.dt.month]).size().unstack(0))
