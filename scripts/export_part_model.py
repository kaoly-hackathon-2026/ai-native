"""Exports the part prediction model of predict_part.py, so the app scores it in TypeScript without Python.

Writes app-data/part-model.json (read by lib/parts/predict.ts) and tests/parts/python-top3.json:
200 breakdowns from July-November 2026, never seen in training, with the three parts Python ranks first.
The TypeScript test must find the same three, in the same order.
Run: uv run --with pandas --with scikit-learn python -W ignore scripts/export_part_model.py
"""
import ast
import contextlib
import io
import json
import re
from pathlib import Path

import numpy as np

with contextlib.redirect_stdout(io.StringIO()):
    from predict_part import m, te  # noqa: E402  trains the model exactly as measured there

ROOT = Path(__file__).resolve().parent.parent
DIGITS = 6  # rounding changes no ranking: the test below checks it

# The app knows machine types by their English name: read the table build_app_data.py uses, rather than copy it.
source = (ROOT / "scripts" / "build_app_data.py").read_text(encoding="utf-8")
table = next(n.value for n in ast.parse(source).body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "MACHINE")
english = ast.literal_eval(table)

vectorizer, regression = m.named_steps["tfidfvectorizer"], m.named_steps["logisticregression"]
assert vectorizer.ngram_range == (1, 2) and vectorizer.strip_accents == "unicode" and vectorizer.lowercase and not vectorizer.sublinear_tf
assert vectorizer.norm == "l2" and vectorizer.token_pattern == r"(?u)\b\w\w+\b" and regression.coef_.shape[0] == len(regression.classes_)

terms = sorted(vectorizer.vocabulary_, key=vectorizer.vocabulary_.get)
model = {
    "about": "Logistic regression on TF-IDF words of the customer's description, machine type and brand. Built by scripts/export_part_model.py.",
    "trainedUntil": "2026-06-30",
    # How predict_part.py writes the type: French name, non-word characters as "_".
    "types": {en: "TYPE_" + re.sub(r"\W+", "_", fr) for fr, en in english.items()},
    "terms": terms,
    "idf": [round(float(x), DIGITS) for x in vectorizer.idf_],
    "parts": [str(c) for c in regression.classes_],
    "intercepts": [round(float(x), DIGITS) for x in regression.intercept_],
    # One row per term, one value per part: a term's weights are read together.
    "weights": [[round(float(x), DIGITS) for x in row] for row in regression.coef_.T],
}
(ROOT / "app-data" / "part-model.json").write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

sample = te.sample(200, random_state=1)
probabilities = m.predict_proba(sample.x)
cases = [{"input": x, "top3": [str(regression.classes_[i]) for i in np.argsort(-p, kind="stable")[:3]], "truth": ref}
         for x, p, ref in zip(sample.x, probabilities, sample.ref)]
out = ROOT / "tests" / "parts"
out.mkdir(exist_ok=True)
(out / "python-top3.json").write_text(json.dumps(cases, ensure_ascii=False, indent=1), encoding="utf-8")

hits = sum(c["truth"] in c["top3"] for c in cases)
print(f"{len(terms)} terms, {len(model['parts'])} parts; sample of 200 unseen breakdowns: right part in the top 3 for {hits}")
