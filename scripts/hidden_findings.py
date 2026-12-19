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
