"""Peut-on deviner la pièce avant de partir, avec ce que dit le client au téléphone ?

Apprentissage sur les dépannages jusqu'au 30/06/2026, test sur juillet-novembre 2026 (jamais vus).
Entrées connues AVANT la visite : phrase du client, type et marque de l'appareil. Rien d'autre.
Lancer : uv run --with pandas --with scikit-learn python -W ignore scripts/prediction_piece.py
"""
import contextlib
import io

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

with contextlib.redirect_stdout(io.StringIO()):
    from audit_donnees import *  # noqa: F403

sym = pd.concat([a.drop_duplicates("intervention_id").set_index("intervention_id").symptome_client, b.set_index("N° bon")["Panne signalée"]])
d = I[I.type.eq("depannage") & I.statut.eq("terminee") & I.appareil.ne("")].copy()
d["ref"] = d.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
d = d[d.ref.notna()]
d["x"] = d.id.map(sym).fillna("") + " TYPE_" + d.appareil.map(parc.type).str.replace(r"\W+", "_", regex=True) + " MARQUE_" + d.appareil.map(parc.marque)
tr, te = d[d.date < "2026-07-01"], d[d.date >= "2026-07-01"]
m = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), min_df=3, strip_accents="unicode"), LogisticRegression(max_iter=400, C=5))
freq = tr.ref.value_counts()
vu = freq[freq >= 5].index
m.fit(tr.x[tr.ref.isin(vu)], tr.ref[tr.ref.isin(vu)])
p = m.predict_proba(te.x)
rang = np.argsort(-p, axis=1)
bon = m.classes_[rang] == te.ref.to_numpy()[:, None]
print(f"Entraînement {len(tr)}, test {len(te)} dépannages où une pièce était nécessaire")
for k in (1, 3, 5):
    print(f"Bonne référence dans les {k} premières : {bon[:, :k].any(axis=1).mean():.0%}   (toujours proposer les {k} plus courantes : {te.ref.isin(freq.index[:k]).mean():.0%})")
man = te.resultat.eq("piece_a_commander").to_numpy()
print(f"Parmi les {man.sum()} dépannages de juillet à novembre bloqués faute de pièce, trouvée dans les 3 premières : {bon[man, :3].any(axis=1).mean():.0%} ; dans les 5 : {bon[man, :5].any(axis=1).mean():.0%}")
