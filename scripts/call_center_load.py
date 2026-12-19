"""How much of the after-sales phone load can AI absorb? Run: uv run --with pandas python -W ignore scripts/call_center_load.py"""
import pandas as pd

t = pd.read_csv("data/telephonie/appels_aircall.csv", dtype=str, keep_default_na=False)
t["h"] = pd.to_datetime(t.date_heure)
t = t[(t.h >= "2025-12-01") & t.file.str.startswith("SAV")]
t["s"] = t.duree_s.astype(float)
ok = t[t.decroche.eq("oui")]
print("12 months, after-sales:", len(t), "calls,", len(ok), "answered,", len(t) - len(ok), "lost; mean duration", round(ok.s.mean()), "s")
print(ok.groupby("motif").s.agg(["size", "mean", lambda s: s.sum() / 3600]).round(0).to_string())
con = ok[ok.motif.isin(["suivi_intervention", "nouvelle_panne", "question"])]
sv = con.motif.eq("suivi_intervention")
print(f"Visit tracking among specific reasons: {sv.mean():.0%} (excluding 'other' and blank)")
h = ok.s.sum() / 3600
print(f"Talk time: {h:,.0f} h/year, of which tracking if the share holds: {h * ok.s[ok.motif.eq('suivi_intervention')].sum() / con.s.sum():,.0f} h")
print("Call notes:", ok.note[ok.note.ne("")].value_counts().head(8).to_dict())
p = t[t.decroche.eq("non")].sort_values("h")
r = t.sort_values("h").groupby("numero_appelant").h.shift(-1)
d = (r.reindex(p.index) - p.h).dt.total_seconds() / 60
print(f"Lost calls followed by another call from the same number within 60 min: {(d <= 60).mean():.0%}")
print("Lost per month:", t.groupby(t.h.dt.month).decroche.apply(lambda s: round((s == 'non').mean(), 2)).to_dict())
