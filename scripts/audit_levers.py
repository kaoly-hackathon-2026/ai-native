"""Ranks the profit levers: field app, return visits, contracts, collections, quotes, identities.

Run: uv run --with pandas python -W ignore scripts/audit_levers.py
Reuses the tables and rules of audit_losses.py. Assumptions are named HYP_*.
"""
import contextlib
import io
import re
import unicodedata

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

YEAR_AGO = EXPORT - pd.DateOffset(years=1)
T = read_export("rh/salaries.csv")


def cout(s):
    n = [float(x) for x in re.findall(r"\d+", s)]
    return sum(n) / len(n) * 1000 if n else np.nan


T["cout"] = T.cout_annuel_charge_tranche.map(cout)
tech = T[T.service.eq("Technique") & T.date_sortie.eq("")]
HYP_HOURS = 1600  # hours worked per technician per year
hourly_cost = tech.cout.mean() / HYP_HOURS
HYP_LYON_TRAVEL = 48  # not recorded in Lyon: assumed equal to the Paris average

title("A. Does the Paris app change anything?")
app = pd.Timestamp("2025-06-02")
z = I[(I.du > 0) & (I.date < CUTOFF)].copy()
z["nf"] = z.id.isin(net.id)
z["periode"] = np.where(z.site.eq("Lyon"), "Lyon paper", np.where(z.rapport.eq("app"), "Paris app", "Paris paper"))
g = z.groupby("periode").agg(n=("nf", "size"), not_invoiced=("nf", "mean"), lost=("du", lambda s: s[z.nf.loc[s.index]].sum()), days=("date", lambda s: (s.max() - s.min()).days))
g["lost_per_year"] = g.lost / g.days * 365
print(g.round(3).to_string())
E_ = elig.copy(); E_["per"] = E_.intervention_id.map(I.set_index("id").rapport) + " " + E_.intervention_id.map(I.set_index("id").site)
E_["recl"] = E_.intervention_id.isin(gar.intervention_id)
print(E_.groupby("per").recl.agg(["size", "mean"]).round(2).to_string())
fv = I[done & dep].groupby(["site", "rapport"]).resultat.apply(lambda s: (s == "resolu").mean())
print("Fixed on the first visit:", fv.round(3).to_dict())

title("B. Cost of return visits, last 12 months")
rr = I[rev & (I.date >= YEAR_AGO) & I.statut.ne("annulee")].copy()
rr["h"] = (rr.duree.fillna(60) + rr.trajet.fillna(HYP_LYON_TRAVEL)) / 60
rr["offert"] = rr.du.eq(0)
print(f"Loaded hourly cost {hourly_cost:.0f} €; {len(rr)} return visits, {rr.h.sum():,.0f} h, {rr.h.sum()*hourly_cost:,.0f} € of time; labour/parts billed {rr.facture.sum():,.0f} €")
pc = I[dep & done & (I.date >= YEAR_AGO) & I.resultat.eq("piece_a_commander")].copy()
pc["ref"] = pc.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
vc = pc.ref.value_counts()
v26 = vc.head(26)
h = rr.h.mean()
px = cat.prix_achat_ht.astype(float)
print(f"Missing part: {len(pc)} breakdowns/year; top 26 refs = {v26.sum()} ; avoidable time at most {v26.sum()*h*hourly_cost:,.0f} €/year")
print("Buying one of each of the 26 refs for one van:", f"{px.reindex(v26.index).sum():,.0f} €", "| 62 vans:", f"{px.reindex(v26.index).sum()*62:,.0f} €")
sv = read_export("stock/stock_vehicules.csv"); sv["val"] = sv.quantite.astype(float) * sv.ref.map(px)
dem = set(vc[vc >= 5].index)
print(f"Van stock {sv.val.sum():,.0f} €, of which refs needed < 5 times a year {sv.val[~sv.ref.isin(dem)].sum():,.0f} €")

title("C. Contract profitability, last 12 months")
c12 = I[(I.date >= YEAR_AGO) & I.formule.isin(["Essentiel", "Confort", "Premium"]) & I.statut.ne("annulee")].copy()
c12["h"] = (c12.duree.fillna(60) + c12.trajet.fillna(HYP_LYON_TRAVEL)) / 60
parts["achat"] = parts.q * parts.ref_piece.map(px)
c12["achat"] = c12.id.map(parts.groupby("intervention_id").achat.sum()).fillna(0)
act = contracts[(contracts.debut <= YEAR_AGO) & (contracts.statut.eq("actif"))]
k = c12[c12.contrat.isin(act.index)].groupby("contrat").agg(h=("h", "sum"), achat=("achat", "sum"), fac=("facture", "sum"))
m = act.join(k).fillna({"h": 0, "achat": 0, "fac": 0})
m["cout"] = m.h * hourly_cost + m.achat
m["marge"] = m.prix + m.fac - m.cout
print(m.groupby("formule").agg(n=("prix", "size"), price=("prix", "sum"), billed=("fac", "sum"), cost=("cout", "sum"), margin=("marge", "sum"), loss_making=("marge", lambda s: (s < 0).sum()), loss=("marge", lambda s: s[s < 0].sum())).round(0).to_string())

title("D. Collections")
pay = F[F.regle.notna() & (F.date >= YEAR_AGO)].copy(); pay["j"] = (pay.regle - pay.date).dt.days; pay["ret"] = (pay.regle - pay.ech).dt.days
print("Median payment delay / median lateness:", pay.j.median(), pay.ret.median(), "| weighted by amount", round((pay.j*pay.ttc).sum()/pay.ttc.sum()))
rel = pd.concat([fi.nb_relances, fl.Relances], ignore_index=True)
late = F[F.regle.isna() & (F.ech < EXPORT)].copy(); late["rel"] = pd.to_numeric(rel.reindex(late.index), errors="coerce").fillna(0)
late["tranche"] = pd.cut(late.ttc, [0, 300, 1000, 5000, 1e9], labels=["<300", "300-1k", "1-5k", ">5k"])
print(late.groupby("tranche", observed=True).agg(n=("ttc", "size"), ttc=("ttc", "sum"), never_chased=("rel", lambda s: (s == 0).mean())).round(2).to_string())
print(f"Overdue and never chased: {late.ttc[late.rel.eq(0)].sum():,.0f} € over {(late.rel.eq(0)).sum()} invoices")

title("E. Lapsed contracts: still customers?")
ech = contracts[contracts.statut.eq("échu non renouvelé")]
renewed = set(contracts.client_ref[contracts.statut.eq("actif")])
enc = ech[~ech.client_ref.isin(renewed)]
still_active = enc[enc.client_ref.isin(I.client[I.date >= EXPORT - pd.DateOffset(months=6)])]
print(f"{len(enc)} with no other active contract ({enc.prix.sum():,.0f} €/year) ; still serviced in the last 6 months: {len(still_active)} ({still_active.prix.sum():,.0f} €/year)")
M = [body for body in pd.read_json(D / "messagerie/courriels.jsonl", lines=True).query("boite.str.startswith('contrats')", engine="python").corps]
prop = set(re.findall(r"CT-[A-Z]+-\d+", " ".join(M)))
print("Lapsed with a proposal in the contracts mailbox:", ech.index.isin(prop).mean().round(2), "| renewed:", contracts[contracts.reconduction.eq("expresse") & contracts.statut.eq("actif") & contracts.dernier_renouvellement.ne("")].index.isin(prop).mean().round(2))

title("F. Quotes, last 12 months")
q12 = q[(pd.to_datetime(q.date_demande) >= YEAR_AGO)]
print(f"{len(q12)} quotes, {q12.m.sum():,.0f} €, signed {q12.m[q12.statut.eq('accepte')].sum():,.0f} €, no answer {q12.m[q12.statut.eq('sans_reponse')].sum():,.0f} €")
demand = I[I.resultat.eq("devis_a_faire") & (I.date < EXPORT - pd.Timedelta(days=60))]
print("Technician quote requests without a linked quote:", f"{(~demand.id.isin(q.intervention_liee)).sum()} / {len(demand)} ({(~demand.id.isin(q.intervention_liee)).mean():.0%})")
lie = q[q.intervention_liee.ne("")]; ok = lie[lie.statut.eq("accepte")]
print(f"Quotes from the field: signed {len(ok)/len(lie):.0%}, median amount {lie.m.median():,.0f} €")

title("G. Identities")
actif = T[T.date_sortie.eq("")]
print("Active employees", len(actif), "| initials shared by Lyon technicians:", tech[tech.site.eq("Vénissieux")].initiales.value_counts().loc[lambda s: s > 1].to_dict())
amb = lyon.tech.isin(["LMA", "DDE"])
print("Lyon jobs with an ambiguous technician:", amb.sum(), f"({amb.mean():.1%})")


def key(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


ci, cl = read_export("crm/clients_idf_sellsy.csv"), read_export("crm/clients_lyon_ebp.csv", lyon=True)
sir = ci.siret.str.replace(" ", ""); sl = cl.Siret.str.replace(" ", "")
print("Paris accounts sharing a SIRET:", int(sir[sir.ne("")].duplicated(keep=False).sum()), "| Lyon :", int(sl[sl.ne("")].duplicated(keep=False).sum()), "| SIRETs present in both branches:", len((set(sir) & set(sl)) - {""}))
tel = ci.telephone.str.replace(" ", ""); nom = ci.raison_sociale.map(key) + ci.code_postal
print("Paris, same name and postcode:", int(nom.duplicated(keep=False).sum()), "| same phone:", int(tel[tel.ne("")].duplicated(keep=False).sum()))
print("Paris accounts located around Lyon:", int(ci.code_postal.str.startswith("69").sum()), "| empty SIRETs", int(sir.eq("").sum()), int(sl.eq("").sum()))

title("H. Current leak: last 12 closed months (up to six weeks before the export)")
D12 = CUTOFF - pd.DateOffset(years=1)
n12 = net[net.date >= D12]
without_part = on_invoice[(on_invoice.facture - on_invoice.du).abs() < 1]
p12 = without_part[(without_part.date >= D12) & (without_part.date < CUTOFF)].vente.sum()
p12b = fact[fact.id.isin(n12.id)].vente.sum()
print(n12.groupby("site").du.agg(["size", "sum"]).round(0).to_string())
print(f"Parts missing on invoiced jobs {p12:,.0f} € ; on jobs never invoiced {p12b:,.0f} € ; TOTAL {n12.du.sum()+p12+p12b:,.0f} €/year")
print("Under six weeks old, no invoice yet:", end=" ")
recent = I[(I.du > 0) & I.facture.isna() & (I.date >= CUTOFF)]
print(recent.groupby("site").du.agg(["size", "sum"]).round(0).to_dict())

title("I. Lapsed contracts: what those customers pay since")
hc12 = I[(I.date >= YEAR_AGO) & I.client.isin(still_active.client_ref)]
hc12 = hc12[hc12.date > hc12.client.map(still_active.groupby("client_ref").fin.max())]
mois = ((EXPORT - still_active.fin.clip(lower=YEAR_AGO)).dt.days / 365)
print(f"Contract revenue lost over the period {(still_active.prix*mois).sum():,.0f} €, billed instead {hc12.facture.sum():,.0f} €")

title("J. Accounts: where growth goes, 2024 -> 2026 (€k)")
for n_, x_, y_ in [("Revenue", 12210, 14150), ("Purchases", 4270, 5190), ("Staff", 6480, 7410), ("Other costs", 1180, 1420)]:
    print(f"{n_:20s} {y_-x_:+6d}  ({y_/x_-1:+.1%})")
print(F[F.date >= YEAR_AGO].groupby(["site", "nature"]).ht.sum().round(0).to_string())
print(tech[tech.site.eq("Vénissieux") & tech.initiales.isin(["LMA", "DDE"])][["matricule", "prenom", "nom", "initiales", "poste"]].to_string())
print("Initials unknown to HR:", set(lyon.tech) - set(T.initiales))
