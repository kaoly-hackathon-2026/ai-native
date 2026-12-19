"""Classe les leviers de résultat : appli, retours, contrats, relances, devis, identités.

Lancer : uv run --with pandas python -W ignore scripts/audit_leviers.py
Réutilise les tables et règles de audit_donnees.py. Les hypothèses sont nommées HYP_*.
"""
import contextlib
import io
import re
import unicodedata

with contextlib.redirect_stdout(io.StringIO()):
    from audit_donnees import *  # noqa: F403

AN = EXPORT - pd.DateOffset(years=1)
T = lire("rh/salaries.csv")


def cout(s):
    n = [float(x) for x in re.findall(r"\d+", s)]
    return sum(n) / len(n) * 1000 if n else np.nan


T["cout"] = T.cout_annuel_charge_tranche.map(cout)
tech = T[T.service.eq("Technique") & T.date_sortie.eq("")]
HYP_HEURES = 1600  # heures travaillées par an et par technicien
cout_h = tech.cout.mean() / HYP_HEURES
HYP_TRAJET_LYON = 48  # non saisi à Lyon : médiane supposée égale à la moyenne de Paris

titre("A. L'appli de Paris change-t-elle quelque chose ?")
app = pd.Timestamp("2025-06-02")
z = I[(I.du > 0) & (I.date < CUTOFF)].copy()
z["nf"] = z.id.isin(net.id)
z["periode"] = np.where(z.site.eq("Lyon"), "Lyon papier", np.where(z.rapport.eq("app"), "Paris appli", "Paris papier"))
g = z.groupby("periode").agg(n=("nf", "size"), non_facture=("nf", "mean"), perdu=("du", lambda s: s[z.nf.loc[s.index]].sum()), jours=("date", lambda s: (s.max() - s.min()).days))
g["perdu_par_an"] = g.perdu / g.jours * 365
print(g.round(3).to_string())
E_ = elig.copy(); E_["per"] = E_.intervention_id.map(I.set_index("id").rapport) + " " + E_.intervention_id.map(I.set_index("id").site)
E_["recl"] = E_.intervention_id.isin(gar.intervention_id)
print(E_.groupby("per").recl.agg(["size", "mean"]).round(2).to_string())
fv = I[fini & dep].groupby(["site", "rapport"]).resultat.apply(lambda s: (s == "resolu").mean())
print("Réparé au premier passage :", fv.round(3).to_dict())

titre("B. Coût des retours, 12 derniers mois")
rr = I[rev & (I.date >= AN) & I.statut.ne("annulee")].copy()
rr["h"] = (rr.duree.fillna(60) + rr.trajet.fillna(HYP_TRAJET_LYON)) / 60
rr["offert"] = rr.du.eq(0)
print(f"Coût horaire chargé {cout_h:.0f} € ; {len(rr)} retours, {rr.h.sum():,.0f} h, {rr.h.sum()*cout_h:,.0f} € de temps ; main-d'œuvre/pièces refacturées {rr.facture.sum():,.0f} €")
pc = I[dep & fini & (I.date >= AN) & I.resultat.eq("piece_a_commander")].copy()
pc["ref"] = pc.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
vc = pc.ref.value_counts()
v26 = vc.head(26)
h = rr.h.mean()
px = cat.prix_achat_ht.astype(float)
print(f"Pièce manquante : {len(pc)} dépannages/an ; 26 premières réf. = {v26.sum()} ; temps évitable max {v26.sum()*h*cout_h:,.0f} €/an")
print("Achat d'un exemplaire des 26 réf. pour un camion :", f"{px.reindex(v26.index).sum():,.0f} €", "| 62 camions :", f"{px.reindex(v26.index).sum()*62:,.0f} €")
sv = lire("stock/stock_vehicules.csv"); sv["val"] = sv.quantite.astype(float) * sv.ref.map(px)
dem = set(vc[vc >= 5].index)
print(f"Stock camions {sv.val.sum():,.0f} €, dont réf. demandées < 5 fois/an {sv.val[~sv.ref.isin(dem)].sum():,.0f} €")

titre("C. Rentabilité des contrats, 12 derniers mois")
c12 = I[(I.date >= AN) & I.formule.isin(["Essentiel", "Confort", "Premium"]) & I.statut.ne("annulee")].copy()
c12["h"] = (c12.duree.fillna(60) + c12.trajet.fillna(HYP_TRAJET_LYON)) / 60
pieces["achat"] = pieces.q * pieces.ref_piece.map(px)
c12["achat"] = c12.id.map(pieces.groupby("intervention_id").achat.sum()).fillna(0)
act = contrats[(contrats.debut <= AN) & (contrats.statut.eq("actif"))]
k = c12[c12.contrat.isin(act.index)].groupby("contrat").agg(h=("h", "sum"), achat=("achat", "sum"), fac=("facture", "sum"))
m = act.join(k).fillna({"h": 0, "achat": 0, "fac": 0})
m["cout"] = m.h * cout_h + m.achat
m["marge"] = m.prix + m.fac - m.cout
print(m.groupby("formule").agg(n=("prix", "size"), prix=("prix", "sum"), refacture=("fac", "sum"), cout=("cout", "sum"), marge=("marge", "sum"), deficitaires=("marge", lambda s: (s < 0).sum()), perte=("marge", lambda s: s[s < 0].sum())).round(0).to_string())

titre("D. Encaissement")
pay = F[F.regle.notna() & (F.date >= AN)].copy(); pay["j"] = (pay.regle - pay.date).dt.days; pay["ret"] = (pay.regle - pay.ech).dt.days
print("Délai de paiement médian / retard médian :", pay.j.median(), pay.ret.median(), "| pondéré montant", round((pay.j*pay.ttc).sum()/pay.ttc.sum()))
rel = pd.concat([fi.nb_relances, fl.Relances], ignore_index=True)
late = F[F.regle.isna() & (F.ech < EXPORT)].copy(); late["rel"] = pd.to_numeric(rel.reindex(late.index), errors="coerce").fillna(0)
late["tranche"] = pd.cut(late.ttc, [0, 300, 1000, 5000, 1e9], labels=["<300", "300-1k", "1-5k", ">5k"])
print(late.groupby("tranche", observed=True).agg(n=("ttc", "size"), ttc=("ttc", "sum"), jamais_relance=("rel", lambda s: (s == 0).mean())).round(2).to_string())
print(f"Échu jamais relancé : {late.ttc[late.rel.eq(0)].sum():,.0f} € sur {(late.rel.eq(0)).sum()} factures")

titre("E. Contrats échus : clients encore actifs ?")
ech = contrats[contrats.statut.eq("échu non renouvelé")]
renouv = set(contrats.client_ref[contrats.statut.eq("actif")])
enc = ech[~ech.client_ref.isin(renouv)]
encore = enc[enc.client_ref.isin(I.client[I.date >= EXPORT - pd.DateOffset(months=6)])]
print(f"{len(enc)} sans autre contrat actif ({enc.prix.sum():,.0f} €/an) ; encore dépannés depuis 6 mois : {len(encore)} ({encore.prix.sum():,.0f} €/an)")
M = [json_ for json_ in pd.read_json(D / "messagerie/courriels.jsonl", lines=True).query("boite.str.startswith('contrats')", engine="python").corps]
prop = set(re.findall(r"CT-[A-Z]+-\d+", " ".join(M)))
print("Échus avec une proposition dans la boîte contrats :", ech.index.isin(prop).mean().round(2), "| renouvelés :", contrats[contrats.reconduction.eq("expresse") & contrats.statut.eq("actif") & contrats.dernier_renouvellement.ne("")].index.isin(prop).mean().round(2))

titre("F. Devis, 12 derniers mois")
q12 = q[(pd.to_datetime(q.date_demande) >= AN)]
print(f"{len(q12)} devis, {q12.m.sum():,.0f} €, signés {q12.m[q12.statut.eq('accepte')].sum():,.0f} €, sans réponse {q12.m[q12.statut.eq('sans_reponse')].sum():,.0f} €")
demand = I[I.resultat.eq("devis_a_faire") & (I.date < EXPORT - pd.Timedelta(days=60))]
print("Demandes de devis des techniciens sans devis lié :", f"{(~demand.id.isin(q.intervention_liee)).sum()} / {len(demand)} ({(~demand.id.isin(q.intervention_liee)).mean():.0%})")
lie = q[q.intervention_liee.ne("")]; ok = lie[lie.statut.eq("accepte")]
print(f"Devis issus du terrain : signés {len(ok)/len(lie):.0%}, montant médian {lie.m.median():,.0f} €")

titre("G. Identités")
actif = T[T.date_sortie.eq("")]
print("Employés actifs", len(actif), "| initiales en double chez les techniciens de Lyon :", tech[tech.site.eq("Vénissieux")].initiales.value_counts().loc[lambda s: s > 1].to_dict())
amb = lyon.tech.isin(["LMA", "DDE"])
print("Bons lyonnais au technicien ambigu :", amb.sum(), f"({amb.mean():.1%})")


def cle(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


ci, cl = lire("crm/clients_idf_sellsy.csv"), lire("crm/clients_lyon_ebp.csv", lyon=True)
sir = ci.siret.str.replace(" ", ""); sl = cl.Siret.str.replace(" ", "")
print("Paris, comptes partageant un SIRET :", int(sir[sir.ne("")].duplicated(keep=False).sum()), "| Lyon :", int(sl[sl.ne("")].duplicated(keep=False).sum()), "| SIRET communs aux deux agences :", len((set(sir) & set(sl)) - {""}))
tel = ci.telephone.str.replace(" ", ""); nom = ci.raison_sociale.map(cle) + ci.code_postal
print("Paris, même nom et code postal :", int(nom.duplicated(keep=False).sum()), "| même téléphone :", int(tel[tel.ne("")].duplicated(keep=False).sum()))
print("Comptes Paris situés en région lyonnaise :", int(ci.code_postal.str.startswith("69").sum()), "| SIRET vides", int(sir.eq("").sum()), int(sl.eq("").sum()))

titre("H. Fuite actuelle : 12 derniers mois clos (jusqu'à six semaines avant l'export)")
D12 = CUTOFF - pd.DateOffset(years=1)
n12 = net[net.date >= D12]
ids_ok = sur_facture[(sur_facture.facture - sur_facture.du).abs() < 1]
p12 = ids_ok[(ids_ok.date >= D12) & (ids_ok.date < CUTOFF)].vente.sum()
p12b = fact[fact.id.isin(n12.id)].vente.sum()
print(n12.groupby("site").du.agg(["size", "sum"]).round(0).to_string())
print(f"Pièces oubliées sur bons facturés {p12:,.0f} € ; sur bons non facturés {p12b:,.0f} € ; TOTAL {n12.du.sum()+p12+p12b:,.0f} €/an")
print("Récupérable tout de suite (moins de six semaines, sans facture) :", end=" ")
jeune = I[(I.du > 0) & I.facture.isna() & (I.date >= CUTOFF)]
print(jeune.groupby("site").du.agg(["size", "sum"]).round(0).to_dict())

titre("I. Contrats échus : ce que le client paie depuis, hors contrat")
hc12 = I[(I.date >= AN) & I.client.isin(encore.client_ref)]
hc12 = hc12[hc12.date > hc12.client.map(encore.groupby("client_ref").fin.max())]
mois = ((EXPORT - encore.fin.clip(lower=AN)).dt.days / 365)
print(f"Contrats perdus sur la période {(encore.prix*mois).sum():,.0f} €, facturé à la place {hc12.facture.sum():,.0f} €")

titre("J. Comptes : où va la croissance 2024 -> 2026 (k€)")
for n_, x_, y_ in [("Chiffre d'affaires", 12210, 14150), ("Achats", 4270, 5190), ("Personnel", 6480, 7410), ("Autres charges", 1180, 1420)]:
    print(f"{n_:20s} {y_-x_:+6d}  ({y_/x_-1:+.1%})")
print(F[F.date >= AN].groupby(["site", "nature"]).ht.sum().round(0).to_string())
print(tech[tech.site.eq("Vénissieux") & tech.initiales.isin(["LMA", "DDE"])][["matricule", "prenom", "nom", "initiales", "poste"]].to_string())
print("Absents des bons :", set(lyon.tech) - set(T.initiales))
