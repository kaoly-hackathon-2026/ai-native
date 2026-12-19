"""Ce que les tableaux de bord ne montrent pas. Lancer : uv run --with pandas python -W ignore scripts/details_caches.py"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    from audit_donnees import *  # noqa: F403

AN = EXPORT - pd.DateOffset(years=1)
pl = lire("interventions/interventions_planifiees.csv")
st = lire("stock/stock_magasins.csv").set_index("ref")[["stock_gennevilliers", "stock_venissieux"]].astype(int)
cp = pd.concat([lire("crm/clients_idf_sellsy.csv").set_index("id_client").code_postal, lire("crm/clients_lyon_ebp.csv", True).set_index("Code").CP])

titre("1. Interventions « en attente de pièce » alors que la pièce est en magasin")
# Les retours déjà planifiés (« pièce reçue ») sont supposés servis d'abord, puis P1, P2, P3. Une unité ne sert qu'une fois.
for reserve in (False, True):
    reste = st.copy()
    if reserve:
        for _, r in pl[pl.type.eq("revisite") & pl.statut.eq("planifiee")].iterrows():
            if r.piece_attendue in reste.index:
                o = ["stock_gennevilliers", "stock_venissieux"]
                for s in (o if r.agence == "Gennevilliers" else o[::-1]):
                    if reste.loc[r.piece_attendue, s] > 0:
                        reste.loc[r.piece_attendue, s] -= 1
                        break
    w = pl[pl.statut.eq("en_attente_piece")].sort_values(["priorite", "date_prevue"]); ici = ailleurs = p1 = 0
    for _, r in w.iterrows():
        o = ["stock_gennevilliers", "stock_venissieux"]
        for k, s in enumerate(o if r.agence == "Gennevilliers" else o[::-1]):
            if r.piece_attendue in reste.index and reste.loc[r.piece_attendue, s] > 0:
                reste.loc[r.piece_attendue, s] -= 1
                ici += k == 0; ailleurs += k == 1; p1 += r.priorite == "P1"
                break
    print("Après réservation des retours planifiés" if reserve else "Stock brut", f": {ici+ailleurs} / {len(w)} (même agence {ici}, autre agence {ailleurs}, dont P1 {p1})")

titre("2. Camions qui se croisent")
pl["cp"] = pl.client_ref.map(cp)
g = pl.groupby("cp").size()
print(f"Planning 1-5 déc. : {g[g > 1].sum()} / {len(pl)} interventions partagent leur code postal avec une autre ; codes postaux {len(g)}")
Y = I[(I.date >= AN) & I.statut.ne("annulee")].copy(); Y["jour"] = Y.date.dt.normalize(); Y["cp"] = Y.client.map(cp)
n = Y.groupby(["jour", "cp"]).agg(v=("id", "size"), t=("tech", "nunique"))
print(f"12 mois : {n.v[n.t > 1].sum() / len(Y):.0%} des interventions ont lieu dans un code postal où un autre technicien passe le même jour")
z = Y[Y.type.isin(["preventive", "controle_etancheite"])]; autres = Y[Y.type.isin(["depannage", "revisite"])].groupby("client").jour.apply(list).to_dict()
k = sum(any(0 < abs((x - j).days) <= 30 for x in autres.get(c, [])) for c, j in zip(z.client, z.jour))
print(f"Préventif et contrôles faits à moins de 30 jours d'un autre passage chez le même client, un autre jour : {k} / {len(z)}")

titre("3. Visites préventives promises et non faites (Paris, contrat explicite)")
c = contrats[contrats.statut.eq("actif") & contrats.client_ref.str.startswith("CLI") & (contrats.debut <= AN)].copy()
c["du"] = c.formule.map({"Essentiel": 1, "Confort": 2, "Premium": 2})
x = a.drop_duplicates("intervention_id"); x = x[x.type.eq("preventive") & x.statut.eq("terminee") & (x.date_demande >= "2025-12-01")]
c["fait"] = x.groupby("contrat_id").size().reindex(c.index).fillna(0)
print(f"Dues {c.du.sum()}, manquantes {(c.du - c.fait).clip(lower=0).sum():.0f} ; contrats sans aucune visite : {(c.fait == 0).sum()} / {len(c)}, {c.prix[c.fait == 0].sum():,.0f} €/an")

titre("4. Machines à bout de souffle")
m = I[I.type.eq("depannage") & (I.date >= AN) & I.appareil.ne("")].groupby("appareil").size(); m = m[m >= 3]
p3 = parc.loc[m.index]; age = (EXPORT - date_mixte(p3.date_mise_en_service)).dt.days / 365
dv = set(q.client_ref[(pd.to_datetime(q.date_demande) >= AN) & ~q.objet.str.contains("Contrat")])
print(f"{len(m)} appareils avec 3 pannes ou plus en 12 mois, âge médian {age.median():.0f} ans ; chez un client sans aucun devis travaux ou matériel sur 12 mois : {(~p3.client_ref.isin(dv)).sum()}")

titre("5. Boîtes mail")
M = pd.read_json(D / "messagerie/courriels.jsonl", lines=True); ext = ~M.de.str.contains("brevane")
s = M[M.boite.str.startswith("devis") & ~ext]
print("Relances de devis envoyées :", int((s.corps + s.objet).str.contains("relan|sans réponse|sans retour|toujours intéress|avez-vous pu", case=False).sum()), "sur", len(s), "e-mails sortants ;", int(M[M.boite.str.startswith("devis") & ext].corps.str.contains("concurrent").sum()), "clients annoncent partir à la concurrence faute de devis")
v = M[M.boite.str.startswith("sav") & ext]
print("E-mails de clients qui réclament un passage :", int(v.objet.str.contains(r"relance|Toujours personne|\?\? technicien").sum()), "sur", len(v))

titre("6. Retards de paiement : indemnité légale de 40 € par facture entre professionnels")
f = F[(F.ech >= AN) & (F.ech < EXPORT)]; r = f[(f.regle > f.ech) | f.regle.isna()]
print(f"{len(r)} factures payées en retard ou échues impayées sur 12 mois : {len(r)*40:,.0f} € théoriques ; nature d'une telle facture dans les exports : {F.nature.str.contains('indem|penal').sum()}")
