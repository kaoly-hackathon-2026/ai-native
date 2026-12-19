"""Chiffre les fuites de Brévane à partir des exports bruts.

Lancer : uv run --with pandas python scripts/audit_donnees.py
Chaque règle vient d'un document de data/documents/ (cité en commentaire).
Les montants sont HT, sur la fenêtre 01/12/2024 - 30/11/2026 (24 mois) sauf mention contraire.
"""
from pathlib import Path

import numpy as np
import pandas as pd

D = Path(__file__).resolve().parent.parent / "data"
EXPORT = pd.Timestamp("2026-12-01")
CUTOFF = EXPORT - pd.Timedelta(days=42)  # « jamais facturé après six semaines » (conditions_contrats)
CONSOMMABLES = {"FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"}  # garanties_fabricants
MOIS_GARANTIE = {"Polarys": 24, "Glacéo": 24, "Vulcane": 24, "Frigonord": 12, "Thermaline": 12, "Inoxa": 12, "Kalda": 12}
PRG = {"R404A": 3922, "R134a": 1430, "R452A": 2140, "R449A": 1397, "R290": 3, "R744": 1}  # memo_fluides


def lire(f, lyon=False):
    return pd.read_csv(D / f, dtype=str, keep_default_na=False,
                       sep=";" if lyon else ",", encoding="utf-8-sig")


def nombre(s):
    return pd.to_numeric(s.str.replace(r"[\s\u00a0\u202f]", "", regex=True).str.replace(",", "."), errors="coerce")


def date_fr(s):
    return pd.to_datetime(s, dayfirst=True, format="mixed", errors="coerce")


def date_mixte(s):
    """Le parc mélange AAAA-MM-JJ et JJ/MM/AA(AA) : on lit chaque format explicitement."""
    iso = pd.to_datetime(s, format="%Y-%m-%d", errors="coerce")
    return iso.fillna(pd.to_datetime(s, format="%d/%m/%Y", errors="coerce")).fillna(pd.to_datetime(s, format="%d/%m/%y", errors="coerce"))


def duree_lyon(s):
    hm = s.str.extract(r"^(\d+)h(\d*)$")
    return (pd.to_numeric(hm[0]) * 60 + pd.to_numeric(hm[1].replace("", "0"))).fillna(pd.to_numeric(s, errors="coerce"))


def titre(t):
    print(f"\n=== {t} ===")


# ---------- Chargement et normalisation ----------
parc = lire("parc/parc_equipements.csv").set_index("equipement_id")
contrats = lire("contrats/contrats_maintenance.csv").set_index("contrat_id")
contrats["debut"] = pd.to_datetime(contrats.date_debut)
contrats["fin"] = pd.to_datetime(contrats.date_fin.replace("", None)).fillna(pd.Timestamp("2100-01-01"))
contrats["prix"] = contrats.prix_annuel_ht.astype(float)

a = lire("interventions/interventions_idf.csv")
idf = pd.DataFrame({
    "id": a.intervention_id, "site": "Paris", "client": a.client_ref, "appareil": a.equipement_id,
    "type": a.type, "date": pd.to_datetime(a.debut_intervention, errors="coerce"),
    "demande": pd.to_datetime(a.date_demande), "duree": pd.to_numeric(a.duree_sur_site_min, errors="coerce"),
    "trajet": pd.to_numeric(a.trajet_min, errors="coerce"),
    "statut": a.statut, "resultat": a.resultat, "texte": a.compte_rendu, "rapport": a.rapport,
    "origine": a.intervention_origine, "tech": a.technicien, "panne": a.code_panne})
b = lire("interventions/interventions_lyon.csv", lyon=True)
TYPES = {"DEP": "depannage", "RETOUR": "revisite", "CTRL FLUIDE": "controle_etancheite", "PREV": "preventive",
         "INSTAL": "installation", "VISITE": "visite_devis"}
lyon = pd.DataFrame({
    "id": b["N° bon"], "site": "Lyon", "client": b["Code client"],
    "appareil": b["Matériel"].where(b["Matériel"].str.startswith("EQ-"), ""), "type": b.Type.map(TYPES),
    "date": date_fr(b["Date interv"]), "demande": date_fr(b["Date demande"]), "duree": duree_lyon(b["Durée"]),
    "statut": b.Etat.map({"TERMINEE": "terminee", "CLIENT ABSENT": "client_absent", "ANNULEE": "annulee"}),
    "resultat": b["Résultat"].str.replace(" ", "_"), "texte": b.Observations, "rapport": "papier",
    "origine": "", "tech": b.Tech, "saisie": date_fr(b["Saisi le"])})
I = pd.concat([idf, lyon], ignore_index=True)
print("Lignes en double :", int(I.id.duplicated().sum()), "dont strictement identiques :", int(I.duplicated().sum()))
I = I.drop_duplicates("id").reset_index(drop=True)  # un bon ressaisi deux fois n'est dû qu'une fois

# Couverture : contrat de l'appareil, actif au jour de l'intervention.
I["contrat"] = I.appareil.map(parc.contrat_id).fillna("")
for c in ("debut", "fin", "formule"):
    I[c] = I.contrat.map(contrats[c])
couvert = I.debut.notna() & (I.debut <= I.date) & (I.date <= I.fin)
I["formule"] = I.formule.where(couvert, "hors")
# Prudence : appareil non identifié chez un client ayant un contrat actif ce jour-là => exclu des pertes.
actifs = contrats.groupby("client_ref")[["debut", "fin"]].apply(lambda g: list(zip(g.debut, g.fin)))
sans_eq = I.appareil.eq("")
I.loc[sans_eq, "formule"] = [
    "inconnu" if any(d <= j <= f for d, f in actifs.get(c, [])) else "hors"
    for c, j in zip(I.client[sans_eq], I.date[sans_eq])]

cat = lire("stock/catalogue_pieces.csv").set_index("ref")
pieces = lire("interventions/pieces_utilisees.csv")
pieces["q"] = pieces.quantite.astype(float)
pieces["vente"] = pieces.q * pieces.ref_piece.map(cat.prix_vente_ht.astype(float))
I["pieces_ht"] = I.id.map(pieces.groupby("intervention_id").vente.sum()).fillna(0)

fi = lire("finance/factures_idf_sage.csv")
fl = lire("finance/factures_lyon_ebp.csv", lyon=True)
F = pd.concat([
    pd.DataFrame({"site": "Paris", "client": fi.client_ref, "nature": fi.nature, "inter": fi.intervention_id,
                  "ht": fi.montant_ht.astype(float), "ttc": fi.montant_ttc.astype(float), "date": pd.to_datetime(fi.date_facture),
                  "ech": pd.to_datetime(fi.date_echeance), "regle": pd.to_datetime(fi.date_reglement.replace("", None))}),
    pd.DataFrame({"site": "Lyon", "client": fl["Code client"], "nature": fl.Nature.str.lower(), "inter": fl["Réf. bon"],
                  "ht": nombre(fl["Total HT"]), "ttc": nombre(fl["Total TTC"]), "date": date_fr(fl.Date),
                  "ech": date_fr(fl["Echéance"]), "regle": date_fr(fl["Réglée le"].replace("", None))})], ignore_index=True)
liees = F[F.inter.ne("")].set_index("inter")
I["facture"] = I.id.map(liees.ht)
I["date_facture"] = I.id.map(liees.date)

# ---------- 1. Montant dû selon la grille et le contrat ----------
paris = I.site.eq("Paris")
trajet = np.where(paris, 79, 69)
taux = np.where(paris, 92, 86)
mo = np.maximum(np.ceil(I.duree.fillna(60) / 30) * 0.5, 1) * taux
dep, rev = I.type.eq("depannage"), I.type.eq("revisite")
hors, ess, conf = (I.formule.eq(x) for x in ("hors", "Essentiel", "Confort"))
due = pd.Series(0.0, index=I.index)
fini = I.statut.eq("terminee")
due[fini & dep & hors] = (trajet + mo + I.pieces_ht)[fini & dep & hors]
due[fini & dep & ess] = (mo + I.pieces_ht)[fini & dep & ess]
due[fini & dep & conf] = I.pieces_ht[fini & dep & conf]
due[fini & rev & hors] = (mo + I.pieces_ht)[fini & rev & hors]
due[fini & rev & (ess | conf)] = I.pieces_ht[fini & rev & (ess | conf)]
due[fini & I.type.eq("controle_etancheite") & hors] = np.where(paris, 145, 135)[fini & I.type.eq("controle_etancheite") & hors]
due[I.statut.eq("client_absent") & dep & hors] = trajet[I.statut.eq("client_absent") & dep & hors]
I["du"] = due

titre("1. Interventions facturables jamais facturées (plus de 6 semaines)")
trou = I[(I.du > 0) & I.facture.isna() & (I.date < CUTOFF)]
base = I[(I.du > 0) & (I.date < CUTOFF)]
print(trou.groupby(["site", "type", "statut"]).du.agg(["size", "sum"]).round(0))
for s in ("Paris", "Lyon"):
    t, x = trou[trou.site.eq(s)], base[base.site.eq(s)]
    print(f"{s}: {len(t)} / {len(x)} = {len(t)/len(x):.1%}, {t.du.sum():,.0f} €")
print(f"TOTAL brut {trou.du.sum():,.0f} € sur ~22,5 mois")
# EBP perd parfois la référence du bon : on retire les factures Lyon sans référence qui pourraient correspondre.
orph = F[F.site.eq("Lyon") & F.nature.eq("intervention") & F.inter.eq("")]
print("Factures intervention Lyon sans réf. de bon :", len(orph), f"{orph.ht.sum():,.0f} €")
pris, sauf, exact = set(), [], 0
par_client = {c: g for c, g in orph.groupby("client")}
for k, r in trou[trou.site.eq("Lyon")].sort_values("date").iterrows():
    g = par_client.get(r.client)
    if g is None:
        continue
    g = g[~g.index.isin(pris) & (g.date >= r.date) & (g.date <= r.date + pd.Timedelta(days=75))]
    if len(g):
        pris.add((g.ht - r.du).abs().idxmin()); sauf.append(k)
        exact += (g.ht - r.du).abs().min() < 1
net = trou.drop(sauf)
print("Rapprochées par client et date :", len(sauf), "dont montant exact :", exact)
nl = net[net.site.eq("Lyon")]
print(f"NET après rapprochement: Paris {net.du[net.site.eq('Paris')].sum():,.0f} €, Lyon {len(nl)} bons {nl.du.sum():,.0f} €, total {net.du.sum():,.0f} €, /an {net.du.sum()/22.5*12:,.0f} €")
print("Contrôle du calcul (facture / dû, médiane et part exacte à 1 € près) :")
v = I[I.facture.notna() & (I.du > 0)]
print(v.groupby(["site", "type", "formule"]).apply(lambda g: pd.Series({"n": len(g), "med": (g.facture/g.du).median(), "exact": ((g.facture-g.du).abs() < 1).mean()}), include_groups=False).round(2))

titre("2. Facturé à tort à des clients sous contrat")
tort = I[I.facture.notna() & I.formule.isin(["Essentiel", "Confort", "Premium"]) & (I.facture > I.du + 1)]
print(tort.groupby(["site", "formule", "type"]).apply(lambda g: pd.Series({"n": len(g), "trop": (g.facture-g.du).sum()}), include_groups=False).round(0))

titre("3. Délai intervention -> facture (médiane, jours)")
I["delai"] = (I.date_facture - I.date).dt.days
I["sem"] = I.date.dt.year.astype("Int64").astype(str) + "-S" + ((I.date.dt.month + 5) // 6).astype("Int64").astype(str)
print(I[I.facture.notna()].groupby(["site", "sem"]).delai.median())
print("Ressaisie des bons Lyon (médiane, p90) :", (lyon.saisie - lyon.date).dt.days.quantile([.5, .9]).tolist())

titre("4. Réparé dès la première visite")
d = I[fini & dep]
print(d.groupby("site").resultat.value_counts(normalize=True).unstack().round(3))
r = I[rev & fini]
print("Revisites terminées :", r.groupby("site").size().to_dict(), "| durée moyenne", r.duree.mean().round(0), "| trajet moyen Paris", idf.trajet.mean().round(0))
par = d[d.resultat.eq("piece_a_commander")]
ref = par.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
print("Familles manquantes :", ref.str[:5].str.rstrip("-").value_counts().head(10).to_dict())
kit = set(lire("stock/stock_vehicules.csv").ref)
print(f"Réf. manquante hors kit 2019 : {(~ref.dropna().isin(kit)).mean():.0%}")
top = ref.value_counts()
print("Nombre de références couvrant 50 % des manques :", int((top.cumsum() / top.sum() < .5).sum() + 1), "sur", len(top))

titre("4 bis. Pièces posées d'après le compte rendu mais absentes du relevé de pièces")
pose = I[fini & I.texte.str.contains("rempla|chang", case=False, na=False)].copy()
pose["ref"] = pose.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
pose = pose[pose.ref.notna()]
pose["vente"] = pose.ref.map(cat.prix_vente_ht.astype(float))
abs_ = pose[~pose.id.isin(pieces.intervention_id)]
fact = abs_[abs_.formule.isin(["hors", "Essentiel", "Confort"])]
print(f"{len(abs_)} / {len(pose)} bons, dont pièce facturable {len(fact)} pour {fact.vente.sum():,.0f} €", abs_.groupby("site").size().to_dict())
non_fact = abs_[abs_.id.isin(net.id)]
sur_facture = fact[fact.facture.notna()]
print(f"Bon facturé sans la pièce : {((sur_facture.facture - sur_facture.du).abs() < 1).sum()} / {len(sur_facture)}, {sur_facture.vente[(sur_facture.facture - sur_facture.du).abs() < 1].sum():,.0f} € ; facture avec la pièce : {((sur_facture.facture - sur_facture.du - sur_facture.vente).abs() < 1).sum()}")
print(f"Pièces sur des bons jamais facturés (à ajouter au point 1) : {len(non_fact[non_fact.id.isin(fact.id)])}, {fact.vente[fact.id.isin(net.id)].sum():,.0f} €")

titre("5. Garanties constructeur jamais réclamées")
eqs = I.set_index("id").appareil
P = pieces.copy()
P["appareil"] = P.intervention_id.map(eqs).fillna("")
P["date"] = P.intervention_id.map(I.set_index("id").date)
P["mes"] = date_mixte(P.appareil.map(parc.date_mise_en_service))
P["fab"] = P.ref_piece.map(cat.marque)
P["marque_eq"] = P.appareil.map(parc.marque)
P["fam"] = P.ref_piece.str[:5].str.rstrip("-")
P["achat"] = P.q * P.ref_piece.map(cat.prix_achat_ht.astype(float))
age = (P.date - P.mes).dt.days / 30.44
elig = P[(age >= 0) & (age <= P.marque_eq.map(MOIS_GARANTIE)) & ~P.fam.isin(CONSOMMABLES)]
gar = lire("stock/garanties_constructeur.csv")
manq = elig[~elig.intervention_id.isin(gar.intervention_id)]
print(f"Éligibles {len(elig)}, non réclamées {len(manq)} ({len(manq)/len(elig):.0%}), valeur {(manq.achat+65).sum():,.0f} € (pièce + 65 €)")
enc = manq[manq.date >= EXPORT - pd.Timedelta(days=60)]
print(f"Encore récupérables (< 60 jours) : {len(enc)} pour {(enc.achat+65).sum():,.0f} €")

titre("6. Contrats à reconduction expresse échus sans signature")
e = contrats[contrats.statut.eq("échu non renouvelé")]
print(len(e), f"contrats, {e.prix.sum():,.0f} €/an ;", "actifs :", contrats.statut.eq("actif").sum(), f"{contrats.prix[contrats.statut.eq('actif')].sum():,.0f} €/an")
x = contrats[contrats.statut.eq("actif") & contrats.reconduction.eq("expresse")].copy()
x["base"] = pd.to_datetime(x.dernier_renouvellement.replace("", None)).fillna(x.debut)
x["echeance"] = x.base + pd.DateOffset(years=1)
pro = x[(x.echeance >= EXPORT) & (x.echeance <= EXPORT + pd.Timedelta(days=90))]
print(f"Échéances sous 90 jours : {len(pro)} pour {pro.prix.sum():,.0f} €/an")

titre("7. Devis")
q = lire("commerce/devis.csv")
q["j"] = (pd.to_datetime(q.date_envoi.replace("", None)) - pd.to_datetime(q.date_demande)).dt.days
q["m"] = q.montant_ht.astype(float)
q["sem"] = q.date_demande.str[:4] + "-S" + ((q.date_demande.str[5:7].astype(int) + 5) // 6).astype(str)
print(q.groupby("sem").j.median().to_dict())
q["tranche"] = pd.cut(q.j, [-1, 2, 5, 10, 20, 400], labels=["0-2", "3-5", "6-10", "11-20", ">20"])
k = q[q.statut.isin(["accepte", "refuse", "sans_reponse"])]
print(k.groupby("tranche", observed=True).agg(n=("m", "size"), signe=("statut", lambda s: (s == "accepte").mean()), silence=("statut", lambda s: (s == "sans_reponse").mean())).round(3))
print(f"Sans réponse : {k.m[k.statut.eq('sans_reponse')].sum():,.0f} €")

titre("8. Encours client au 01/12/2026")
o = F[F.regle.isna()]
late = o[o.ech < EXPORT]
print(f"Impayé {o.ttc.sum():,.0f} € TTC, dont échu {late.ttc.sum():,.0f} € ({len(late)} factures), échu > 90 j {late.ttc[late.ech < EXPORT - pd.Timedelta(days=90)].sum():,.0f} €")

titre("9. Contrôles d'étanchéité hors contrat, jamais proposés")
p = parc.copy()
p["kg"] = nombre(p.charge_kg.str.replace("kg", "", case=False))
p["t"] = p.kg * p.fluide.map(PRG) / 1000
p["dernier"] = date_mixte(p.dernier_controle_etancheite)
p["actif"] = p.contrat_id.map(contrats.statut).eq("actif")
s = p[(p.t > 5)]
hc = s[~s.actif & ~(s.dernier >= EXPORT - pd.DateOffset(years=1))]
sc = s[s.actif & ~(s.dernier >= EXPORT - pd.DateOffset(years=1))]
tarif = np.where(hc.agence.eq("Gennevilliers"), 145, 135)
print(f"Soumis : {len(s)} ; hors contrat non à jour : {len(hc)} chez {hc.client_ref.nunique()} clients, {tarif.sum():,.0f} €/an ; sous contrat en retard : {len(sc)}")
fl_ = p[p.fluide.ne("") & p.fluide.isin(["R404A", "R134a", "R452A", "R449A"])]
print("Charge inconnue parmi les appareils fluorés :", fl_.groupby("agence").kg.apply(lambda z: z.isna().mean()).round(3).to_dict())

titre("10. Téléphone")
t = lire("telephonie/appels_aircall.csv")
t["h"] = pd.to_datetime(t.date_heure)
sav = t[t.file.str.startswith("SAV")]
lun = sav[(sav.h.dt.dayofweek == 0) & (sav.h.dt.hour.isin([8, 9]))]
print(f"SAV perdus {sav.decroche.eq('non').mean():.1%} ; lundi 8h-10h {lun.decroche.eq('non').mean():.1%}")
m = sav[sav.decroche.eq("oui")]
print("Motifs renseignés :", m.motif.ne("").mean().round(3), m.motif[m.motif.ne("")].value_counts(normalize=True).round(3).to_dict())

titre("11. Clients hors contrat, 3 pannes ou plus sur 12 mois")
n = I[dep & hors & (I.date >= EXPORT - pd.DateOffset(years=1))].groupby("client").size()
sans = set(n[n >= 3].index) - set(contrats.client_ref[contrats.statut.eq("actif")])
print(len(sans), "clients")

titre("12. Préventif dû ou annulé l'été")
pv = I[I.type.eq("preventive") & fini]
print(pv.groupby([pv.date.dt.year, pv.date.dt.month]).size().unstack(0))
