"""Can we guess the part before leaving, from what the customer says on the phone?

Trained on breakdowns up to 30 Jun 2026, tested on July-November 2026 (never seen).
Inputs known BEFORE the visit only: the customer's words, machine type and brand.
Run: uv run --with pandas --with scikit-learn python -W ignore scripts/predict_part.py
"""
import contextlib
import io

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

sym = pd.concat([a.drop_duplicates("intervention_id").set_index("intervention_id").symptome_client, b.set_index("N° bon")["Panne signalée"]])
d = I[I.type.eq("depannage") & I.statut.eq("terminee") & I.appareil.ne("")].copy()
d["ref"] = d.texte.str.upper().str.extract(r"([A-Z]{4,5}-[A-Z]{3}-\d{3})")[0]
d = d[d.ref.notna()]
d["x"] = d.id.map(sym).fillna("") + " TYPE_" + d.appareil.map(machines.type).str.replace(r"\W+", "_", regex=True) + " MARQUE_" + d.appareil.map(machines.marque)
tr, te = d[d.date < "2026-07-01"], d[d.date >= "2026-07-01"]
m = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), min_df=3, strip_accents="unicode"), LogisticRegression(max_iter=400, C=5))
freq = tr.ref.value_counts()
vu = freq[freq >= 5].index
m.fit(tr.x[tr.ref.isin(vu)], tr.ref[tr.ref.isin(vu)])
p = m.predict_proba(te.x)
rang = np.argsort(-p, axis=1)
bon = m.classes_[rang] == te.ref.to_numpy()[:, None]
print(f"Training {len(tr)}, test {len(te)} breakdowns where a part was needed")
for k in (1, 3, 5):
    print(f"Right reference in the top {k}: {bon[:, :k].any(axis=1).mean():.0%}   (always suggesting the {k} most common: {te.ref.isin(freq.index[:k]).mean():.0%})")
man = te.resultat.eq("piece_a_commander").to_numpy()
print(f"Of the {man.sum()} July-November breakdowns stuck for a missing part, right one in the top 3: {bon[man, :3].any(axis=1).mean():.0%} ; in the top 5: {bon[man, :5].any(axis=1).mean():.0%}")
