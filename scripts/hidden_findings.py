"""What the dashboards do not show. Run: uv run --with pandas python -W ignore scripts/hidden_findings.py"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

YEAR_AGO = EXPORT - pd.DateOffset(years=1)
pl = read_export("interventions/interventions_planifiees.csv")
st = read_export("stock/stock_magasins.csv").set_index("ref")[["stock_gennevilliers", "stock_venissieux"]].astype(int)
cp = pd.concat([read_export("crm/clients_idf_sellsy.csv").set_index("id_client").code_postal, read_export("crm/clients_lyon_ebp.csv", True).set_index("Code").CP])

title("1. Visits 'waiting for a part' while the part is already in the company")
# Three places, in this order: the visit's branch warehouse, the other branch's, then another technician's van of the same branch.
# A van only gives what it holds above its kit target, so no kit is broken; the van with the most spare goes first.
# Return visits already scheduled (part received) are served first, then P1, P2, P3. One unit is used once.
site = read_export("rh/salaries.csv").set_index("matricule").site
vs = read_export("stock/stock_vehicules.csv")
vs["spare"] = (vs.quantite.astype(int) - vs.quantite_cible_kit.astype(int)).clip(lower=0)
vs = vs[vs.spare > 0].assign(agence=lambda d: d.technicien.map(site))
WAREHOUSES = {"Gennevilliers": "stock_gennevilliers", "Vénissieux": "stock_venissieux"}


def take(r, depot, vans):
    """Use one unit of the visit's part from the first place holding one; return 0, 1, 2 for the place, None if nowhere."""
    o = list(WAREHOUSES.values())
    for k, s in enumerate(o if r.agence == "Gennevilliers" else o[::-1]):
        if r.piece_attendue in depot.index and depot.loc[r.piece_attendue, s] > 0:
            depot.loc[r.piece_attendue, s] -= 1
            return k
    v = vans[(vans.ref == r.piece_attendue) & vans.agence.eq(r.agence) & vans.technicien.ne(r.technicien) & (vans.spare > 0)]
    if len(v):
        vans.loc[v.sort_values(["spare", "technicien"], ascending=[False, True]).index[0], "spare"] -= 1
        return 2
    return None


for reserve in (False, True):
    depot, vans = st.copy(), vs.copy()
    if reserve:
        for _, r in pl[pl.type.eq("revisite") & pl.statut.eq("planifiee")].iterrows():
            take(r, depot, vans)
    w = pl[pl.statut.eq("en_attente_piece")].sort_values(["priorite", "date_prevue"])
    got = [(take(r, depot, vans), r.priorite) for _, r in w.iterrows()]
    n = [sum(k == i for k, _ in got) for i in range(3)]; p1 = [sum(k == i and p == "P1" for k, p in got) for i in range(3)]
    assert (vans.spare >= 0).all()
    print("After reserving for scheduled returns" if reserve else "Raw stock",
          f": {sum(n)} / {len(w)} (same branch {n[0]}, other branch {n[1]}, another van {n[2]}, nowhere {len(w) - sum(n)});",
          f"P1 {sum(p1)} / {(w.priorite == 'P1').sum()} (same branch {p1[0]}, other branch {p1[1]}, another van {p1[2]})")

title("2. Vans crossing paths")
pl["cp"] = pl.client_ref.map(cp)
g = pl.groupby("cp").size()
print(f"Schedule 1-5 Dec: {g[g > 1].sum()} / {len(pl)} visits share their postcode with another; postcodes {len(g)}")
Y = I[(I.date >= YEAR_AGO) & I.statut.ne("annulee")].copy(); Y["jour"] = Y.date.dt.normalize(); Y["cp"] = Y.client.map(cp)
n = Y.groupby(["jour", "cp"]).agg(v=("id", "size"), t=("tech", "nunique"))
print(f"12 months: {n.v[n.t > 1].sum() / len(Y):.0%} of visits happen in a postcode another technician visits the same day")
z = Y[Y.type.isin(["preventive", "controle_etancheite"])]; autres = Y[Y.type.isin(["depannage", "revisite"])].groupby("client").jour.apply(list).to_dict()
k = sum(any(0 < abs((x - j).days) <= 30 for x in autres.get(c, [])) for c, j in zip(z.client, z.jour))
print(f"Preventive visits and checks within 30 days of another visit to the same customer, on another day: {k} / {len(z)}")

title("3. Preventive visits promised but not done (Paris, explicit contract)")
c = contracts[contracts.statut.eq("actif") & contracts.client_ref.str.startswith("CLI") & (contracts.debut <= YEAR_AGO)].copy()
c["du"] = c.formule.map({"Essentiel": 1, "Confort": 2, "Premium": 2})
x = a.drop_duplicates("intervention_id"); x = x[x.type.eq("preventive") & x.statut.eq("terminee") & (x.date_demande >= "2025-12-01")]
c["fait"] = x.groupby("contrat_id").size().reindex(c.index).fillna(0)
print(f"Due {c.du.sum()}, missing {(c.du - c.fait).clip(lower=0).sum():.0f} ; contracts with no visit at all: {(c.fait == 0).sum()} / {len(c)}, {c.prix[c.fait == 0].sum():,.0f} €/year")

title("4. Worn-out machines")
m = I[I.type.eq("depannage") & (I.date >= YEAR_AGO) & I.appareil.ne("")].groupby("appareil").size(); m = m[m >= 3]
p3 = machines.loc[m.index]; age = (EXPORT - mixed_date(p3.date_mise_en_service)).dt.days / 365
dv = set(q.client_ref[(pd.to_datetime(q.date_demande) >= YEAR_AGO) & ~q.objet.str.contains("Contrat")])
print(f"{len(m)} machines with 3+ breakdowns in 12 months, median age {age.median():.0f} years; at a customer with no works or equipment quote in 12 months: {(~p3.client_ref.isin(dv)).sum()}")

title("5. Mailboxes")
M = pd.read_json(D / "messagerie/courriels.jsonl", lines=True); ext = ~M.de.str.contains("brevane")
s = M[M.boite.str.startswith("devis") & ~ext]
print("Quote follow-ups sent:", int((s.corps + s.objet).str.contains("relan|sans réponse|sans retour|toujours intéress|avez-vous pu", case=False).sum()), "of", len(s), "outgoing emails;", int(M[M.boite.str.startswith("devis") & ext].corps.str.contains("concurrent").sum()), "messages threaten to go to a competitor for lack of a quote")
v = M[M.boite.str.startswith("sav") & ext]
print("Customer emails chasing a visit:", int(v.objet.str.contains(r"relance|Toujours personne|\?\? technicien").sum()), "of", len(v))

title("6. Late payment: statutory €40 fee per business invoice")
f = F[(F.ech >= YEAR_AGO) & (F.ech < EXPORT)]; r = f[(f.regle > f.ech) | f.regle.isna()]
print(f"{len(r)} invoices paid late or overdue in 12 months: {len(r)*40:,.0f} € in theory; such invoices in the exports: {F.nature.str.contains('indem|penal').sum()}")

title("7. Contracts that leave")
# Since the 2023 model, renewal needs the customer's signature (reconduction=expresse); before, it was tacit.
print("First and last start year by renewal mode:", contracts.groupby("reconduction").debut.agg(["min", "max"]).apply(lambda r: f"{r['min'].year}-{r['max'].year}", axis=1).to_dict())
for mode, gone in (("expresse", "échu non renouvelé"), ("tacite", "résilié")):
    k = contracts[contracts.reconduction.eq(mode)]; lost = k[k.statut.eq(gone)]
    print(f"{mode}: {len(lost)} of {len(k)} {gone} ({len(lost)/len(k):.0%}), {lost.prix.sum():,.0f} €/year")
lapsed = contracts[contracts.statut.eq("échu non renouvelé")]
print("Lapsed per year of end:", lapsed.groupby(lapsed.fin.dt.year).prix.agg(["size", "sum"]).to_dict("index"))
# Paris contracts only: Lyon visits do not name their contract. Exposure = contract life inside the visit export.
pv = a.drop_duplicates("intervention_id"); pv = pv[pv.type.eq("preventive") & pv.statut.eq("terminee")]
k = contracts[contracts.client_ref.str.startswith("CLI")].copy()
k["n"] = pv.groupby("contrat_id").size().reindex(k.index).fillna(0)
k["ans"] = (k.fin.clip(upper=EXPORT) - k.debut.clip(lower=I.date.min().normalize())).dt.days / 365.25
k = k[k.ans > 0]
for s in ("échu non renouvelé", "actif"):
    g = k[k.statut.eq(s)]
    print(f"Paris {s}: {len(g)} contracts, {g.n.mean():.2f} preventive visits each, {(g.n / g.ans).mean():.2f} per year of contract")
print("Months with a preventive visit, both sites:", sorted(int(m) for m in I[I.type.eq("preventive")].date.dt.month.unique()))

title("8. Who pays late, and what is really unchased")
ci = read_export("crm/clients_idf_sellsy.csv").set_index("id_client")
pp = F[F.site.eq("Paris") & F.regle.notna()]; chain = pp.client.map(ci.enseigne_groupe).fillna("").ne("")
d = (pp.regle - pp.date).dt.days
print(f"Paris paid invoices, median days to pay: chains {d[chain].median():.0f} ({chain.sum()}), independents {d[~chain].median():.0f} ({(~chain).sum()}). Lyon has no chain field")
F["relances"] = pd.to_numeric(pd.concat([fi.nb_relances, fl.Relances], ignore_index=True), errors="coerce").fillna(0)
u = F[F.regle.isna()]; quiet = u.relances.eq(0); due = u.ech < EXPORT
for s, m in (("Paris", u.site.eq("Paris")), ("Both sites", u.site.ne(""))):
    print(f"{s}: unpaid {u.ttc[m].sum():,.0f} €, no reminder {u.ttc[m & quiet].sum():,.0f} €, of which not due yet {u.ttc[m & quiet & ~due].sum():,.0f} €, overdue with no reminder {u.ttc[m & quiet & due].sum():,.0f} € incl. VAT")
small = u.site.eq("Paris") & (u.ttc < 500)
print(f"Paris unpaid under €500 incl. VAT: {small.sum()} ({u.ttc[small].sum():,.0f} €), overdue {(small & due).sum()} ({u.ttc[small & due].sum():,.0f} €), overdue with no reminder {(small & due & quiet).sum()} ({u.ttc[small & due & quiet].sum():,.0f} €)")

title("9. Data traps")
cl = read_export("crm/clients_lyon_ebp.csv", True)
both = set(ci.siret.str.replace(" ", "")) & set(cl.Siret.str.replace(" ", "")) - {""}
print("SIRETs in both the Paris and the Lyon customer files:", len(both))
comma = machines.charge_kg.str.contains(",")
ly = machines.agence.eq("Vénissieux")
print(f"charge_kg with a decimal comma: {comma.sum()} rows, {(comma & ly).sum()} in Lyon; Lyon decimals written with a point: {(ly & machines.charge_kg.str.contains(r'[.]')).sum()}; other Lyon rows: {machines.charge_kg[ly & ~comma].value_counts().to_dict()}")
hr = read_export("rh/salaries.csv")
lyon_tech = hr[hr.service.eq("Technique") & hr.date_sortie.eq("") & hr.site.eq("Vénissieux")]  # only Lyon reports are signed with initials
print(f"Employees sharing their initials: {hr.initiales.duplicated(keep=False).sum()} of {len(hr)}; among active Lyon technicians:", lyon_tech.initiales.value_counts().loc[lambda s: s > 1].to_dict())

title("10. Knowledge that left")
out = pd.to_datetime(hr.date_sortie.replace("", None))
# garanties_fabricants.md: the Inoxa portal credentials stayed with Martine, who left in 2024.
left = out >= EXPORT - pd.DateOffset(years=2)
print(f"Leavers since {EXPORT - pd.DateOffset(years=2):%d %b %Y}: {left.sum()} ({hr.poste[left].str.split().str[0].value_counts().to_dict()}), earliest recorded departure {out.min():%d %b %Y}; a Martine in the HR file: {hr.prenom.eq('Martine').any()}")
ix = elig[elig.marque_eq.eq("Inoxa")]
print(f"Inoxa parts under warranty: {len(ix)}, never claimed {(~ix.intervention_id.isin(gar.intervention_id)).sum()}; all brands: {len(missed)} of {len(elig)}")
