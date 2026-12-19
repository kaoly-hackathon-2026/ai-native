"""Exports the part model of predict_part.py so the app can score it without Python.

Run: uv run --with pandas --with scikit-learn python -W ignore scripts/export_part_model.py
Writes app-data/part-model.json (read by lib/parts/predict.ts) and tests/parts/python-top3.json:
200 breakdowns of July-November 2026 with the three references Python ranks first, which the TypeScript scorer must find too.
The exported model is the one measured in predict_part.py, trained up to 30 June 2026: what runs is what was tested.
"""
import contextlib
import io
import json
import re
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from predict_part import *  # noqa: F403

ROOT = Path(__file__).resolve().parent.parent
# The app's English name of each machine type, as build_app_data.py wrote it.
ENGLISH = {machine["id"]: machine["type"] for machine in json.loads((ROOT / "app-data" / "machines.json").read_text(encoding="utf-8"))}
DECIMALS = 4
CASES = 200

vectorizer, regression = m.named_steps["tfidfvectorizer"], m.named_steps["logisticregression"]


def rounded(values):
    return [round(float(v), DECIMALS) for v in values]


model = {
    "trainedUntil": "2026-06-30",
    "trainedOn": len(tr),
    # English machine type of the app -> the token the model was trained with.
    "typeTokens": {ENGLISH[i]: "TYPE_" + re.sub(r"\W+", "_", french) for i, french in machines.type.items() if i in ENGLISH},
    "vocabulary": {term: int(index) for term, index in sorted(vectorizer.vocabulary_.items())},
    "idf": rounded(vectorizer.idf_),
    "classes": regression.classes_.tolist(),
    "intercept": rounded(regression.intercept_),
    "coefficients": [rounded(row) for row in regression.coef_],
}
(ROOT / "app-data" / "part-model.json").write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

sample = te.sample(CASES, random_state=0)
top3 = m.classes_[np.argsort(-m.predict_proba(sample.x), axis=1)[:, :3]]
cases = [
    {"symptom": sym.get(row.id, ""), "type": ENGLISH[row.appareil], "brand": machines.marque[row.appareil], "top3": refs.tolist()}
    for row, refs in zip(sample.itertuples(), top3)
]
tests = ROOT / "tests" / "parts"
tests.mkdir(exist_ok=True)
(tests / "python-top3.json").write_text(json.dumps(cases, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

print(f"{len(model['classes'])} references, {len(model['vocabulary'])} terms, trained on {len(tr)} breakdowns")
print(f"{CASES} test cases written")
