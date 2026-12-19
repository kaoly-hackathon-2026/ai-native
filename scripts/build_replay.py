"""Extracts one real working day, Monday 27 July 2026, for the replay on the home page (app-data/replay.json).

Run: uv run --with pandas python -W ignore scripts/build_replay.py
Amounts owed and invoices come from audit_losses.py. What coldflow.ai bills is not in here: the app's engine calculates it.
Roads between stops are the likely ones, from OpenStreetMap (router.project-osrm.org), kept in app-data/replay-routes.json. They are not GPS tracks.
Lyon's paper slips carry no time: each technician's visits are spread over the day in slip order, and marked as such.
"""
import contextlib
import io
import json
import time
import urllib.request
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

ROOT = Path(__file__).resolve().parent.parent
DAY = pd.Timestamp("2026-07-27")
OPENS, CLOSES = 8 * 60, 18 * 60
VISIT = {"depannage": "breakdown", "revisite": "return", "installation": "installation"}
OUTCOME = {"resolu": "resolved", "piece_a_commander": "part_needed", "non_resolu": "unresolved", "devis_a_faire": "quote_needed"}
BRANCHES = {"Paris": (48.93, 2.29), "Lyon": (45.70, 4.89)}  # town centres of Gennevilliers and Vénissieux
SMALL_WORDS = {"de", "des", "du", "et"}

customers = {c["id"]: c for c in json.loads((ROOT / "app-data" / "customers.json").read_text())}
known_machines = {m["id"] for m in json.loads((ROOT / "app-data" / "machines.json").read_text())}


def readable(name):
    """EBP shouts half of its names in capitals."""
    if name != name.upper():
        return name
    words = [w if w in SMALL_WORDS and i else "'".join(p.capitalize() if len(p) > 1 or not i else p for p in w.split("'")) for i, w in enumerate(name.lower().split())]
    return " ".join(w if w not in ("Ii",) else "II" for w in words)


# The Lyon invoices that lost their job reference, paired exactly as in audit_losses.py, section 1.
paired, used = {}, set()
for k, r in gap[gap.site.eq("Lyon")].sort_values("date").iterrows():
    g = by_customer.get(r.client)
    if g is None:
        continue
    g = g[~g.index.isin(used) & (g.date >= r.date) & (g.date <= r.date + pd.Timedelta(days=75))]
    if len(g):
        paired[k] = (g.ht - r.du).abs().idxmin()
        used.add(paired[k])
assert set(paired) == set(matched), "pairing differs from audit_losses.py"

day = I[I.date.dt.normalize().eq(DAY) & I.statut.ne("annulee")].copy()
day["debut_min"] = day.date.dt.hour * 60 + day.date.dt.minute
for _, g in day[day.site.eq("Lyon")].sort_values("id").groupby("tech"):
    pause = max(CLOSES - OPENS - g.duree.sum(), 0) / len(g)
    clock = OPENS + pause / 2
    for k, r in g.iterrows():
        day.loc[k, "debut_min"] = round(clock)
        clock += r.duree + pause

logged = parts.groupby("intervention_id").apply(lambda g: [dict(ref=r, quantity=float(n)) for r, n in zip(g.ref_piece, g.q)], include_groups=False).to_dict()
out = []
for k, r in day.sort_values(["debut_min", "id"]).iterrows():
    c = customers[r.client]
    invoice = F.loc[paired[k]] if k in paired else None
    billed = float(invoice.ht) if invoice is not None else None if pd.isna(r.facture) else float(r.facture)
    billed_on = invoice.date if invoice is not None else r.date_facture
    # A part the technician wrote in the report, absent from the parts log.
    forgotten = fact.loc[k] if k in fact.index else None
    if k in net.index:
        lost = r.du + (forgotten.vente if forgotten is not None else 0)
    elif forgotten is not None and k not in paired and abs(billed - r.du) < 1:  # same caution as the audit: an invoice paired by guess proves nothing
        lost = forgotten.vente
    else:
        lost = 0
    out.append(dict(
        id=r.id, branch=r.site, van=r.tech or None, customerId=r.client, customer=readable(c["name"]), city=c["city"], lat=c["lat"], lon=c["lon"],
        type=VISIT[r.type], outcome="customer_absent" if r.statut == "client_absent" else OUTCOME[r.resultat], machineId=r.appareil if r.appareil in known_machines else None,
        start=int(r.debut_min), durationMin=int(r.duree), timeRecorded=r.site == "Paris", frenchReport=r.texte,
        parts=logged.get(r.id, []) + ([dict(ref=forgotten.ref, quantity=1.0)] if forgotten is not None else []),
        forgottenPart=forgotten.ref if forgotten is not None else None,
        owed=round(float(r.du) + (float(forgotten.vente) if forgotten is not None else 0), 2),
        invoiced=None if billed is None else round(billed, 2), invoicedOn=None if billed is None else billed_on.strftime("%Y-%m-%d"), lost=round(float(lost), 2)))

(ROOT / "app-data" / "replay.json").write_text("[\n" + ",\n".join(json.dumps(v, ensure_ascii=False, separators=(",", ":")) for v in out) + "\n]\n", encoding="utf-8")
t = pd.DataFrame(out)
print(f"{len(t)} visits: {t.branch.value_counts().to_dict()}, {t.van.nunique()} technicians named, {t.van.isna().sum()} visits unsigned")
print(f"Invoiced {t.invoiced.sum():,.2f} €, finished work never billed {t.lost.sum():,.2f} € on {(t.lost > 0).sum()} visits")
print(t[t.lost > 0][["id", "owed", "invoiced", "lost", "forgottenPart"]].to_string(index=False))

# ---------- Roads: one path per visit, from the van's previous stop, or from the branch in the morning ----------
cache = ROOT / "app-data" / "replay-routes.json"
routes = json.loads(cache.read_text()) if cache.exists() else {}
for _, g in t[t.van.notna()].sort_values(["start", "id"]).groupby("van"):
    here = BRANCHES[g.branch.iloc[0]]
    for v in g.itertuples():
        if v.id not in routes:
            url = f"https://router.project-osrm.org/route/v1/driving/{here[1]},{here[0]};{v.lon},{v.lat}?overview=simplified&geometries=geojson"
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "replay-build"}), timeout=30) as answer:
                best = json.load(answer)["routes"][0]
            routes[v.id] = dict(minutes=round(best["duration"] / 60), path=[[round(x, 4), round(y, 4)] for x, y in best["geometry"]["coordinates"]])
            time.sleep(1)  # shared public service: one call a second
        here = (v.lat, v.lon)
cache.write_text("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(r, separators=(',', ':'))}" for k, r in sorted(routes.items()) if k in set(t.id)) + "\n}\n")
print(f"{len(routes)} roads, {cache.stat().st_size / 1000:.0f} kB")
