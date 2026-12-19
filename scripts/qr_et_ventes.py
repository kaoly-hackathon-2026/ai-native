"""Intérêt du QR code par machine et des propositions faites par le technicien.
Lancer : uv run --with pandas python -W ignore scripts/qr_et_ventes.py"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    from audit_donnees import *  # noqa: F403

AN = EXPORT - pd.DateOffset(years=1)
titre("QR code")
Y = I[(I.date >= AN) & I.statut.eq("terminee") & ~I.type.eq("visite_devis")]
print("Visites sans appareil identifié :", Y.groupby("site").appareil.apply(lambda s: round(s.eq("").mean(), 3)).to_dict(), "soit", int(Y.appareil.eq("").sum()), "sur", len(Y))
vu = Y.appareil[Y.appareil.ne("")].nunique()
print(f"Appareils vus en 12 mois : {vu} / {len(parc)} ({vu/len(parc):.0%})")
print("Appareils sans date de mise en service :", int(date_mixte(parc.date_mise_en_service).isna().sum()), "| clients avec 2 appareils ou plus :", f"{(parc.groupby('client_ref').size() > 1).mean():.0%}")

titre("Propositions possibles sur les visites du 1er au 5 décembre")
pl = lire("interventions/interventions_planifiees.csv")
actifs = set(contrats.client_ref[contrats.statut.eq("actif")])
echus = set(contrats.client_ref[contrats.statut.eq("échu non renouvelé")]) - actifs
D = I[I.type.eq("depannage") & (I.date >= AN)]
pannes_c, pannes_m = D.groupby("client").size(), D[D.appareil.ne("")].groupby("appareil").size()
age = (EXPORT - date_mixte(parc.date_mise_en_service)).dt.days / 365
kg = nombre(parc.charge_kg.str.replace("kg", "", case=False)); t = kg * parc.fluide.map(PRG) / 1000
vieux = ~(date_mixte(parc.dernier_controle_etancheite) >= AN)
etanch = set(parc.client_ref[(t > 5) & vieux]) - actifs
f = pd.DataFrame({
    "remplacement (3 pannes+ et 10 ans+)": [pannes_m.get(e, 0) >= 3 and age.get(e, 0) >= 10 for e in pl.equipement_id],
    "contrat à reprendre": pl.client_ref.isin(echus),
    "contrat à proposer (3 pannes+, aucun contrat)": [pannes_c.get(c, 0) >= 3 and c not in actifs | echus for c in pl.client_ref],
    "contrôle d'étanchéité": pl.client_ref.isin(etanch)})
print(f.sum().to_string()); print(f"Visites avec au moins une proposition : {f.any(axis=1).sum()} / {len(pl)} ; hors étanchéité {f.iloc[:, :3].any(axis=1).sum()}")

titre("Devis nés d'une intervention ou d'ailleurs")
k = q[q.statut.isin(["accepte", "refuse", "sans_reponse"])]
print(k.groupby("origine").agg(n=("m", "size"), signe=("statut", lambda s: round((s == "accepte").mean(), 3)), median=("m", "median")).to_string())
r = k[k.objet.str.contains("Remplacement")]
print("Remplacements seulement :", r.groupby("origine").statut.apply(lambda s: (len(s), round((s == "accepte").mean(), 3))).to_dict())
fini = I[I.statut.eq("terminee") & (I.date >= AN)]
print("Visites terminées sur 12 mois :", len(fini), "; devis nés d'une intervention :", int(((q.origine == "intervention") & (pd.to_datetime(q.date_demande) >= AN)).sum()))
