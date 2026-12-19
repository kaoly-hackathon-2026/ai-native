"""Builds docs/concepts/3d-crm/index.html: five 3D concept views on the app data, in one offline file.

Reads app-data/ (never data/), bundles docs/concepts/3d-crm/app.js with three.js through esbuild,
then inlines the bundle and the Geist font into shell.html. Run: python3 scripts/build_3d_concepts.py
"""
import base64
import collections
import glob
import json
import pathlib
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
R = ROOT / "app-data"
OUT = ROOT / "docs/concepts/3d-crm"
HOTEL = "411LY0702"  # Grand Hôtel des Voyageurs Sud 49, reference case PLAN-2026-0012


def load(name):
    return json.loads((R / name).read_text())


def build_data():
    C = {c["id"]: c for c in load("customers.json")}
    M = load("machines.json")
    T = {t["id"]: t for t in load("technicians.json")}
    P = {p["ref"]: p for p in load("parts.json")}
    S = load("stops.json")
    V = {}
    for f in glob.glob(str(R / "visits/*.json")):
        V.update(json.loads(pathlib.Path(f).read_text()))
    machines = collections.Counter(m["customerId"] for m in M)
    contract = {}
    for k in load("contracts.json"):
        if contract.get(k["customerId"]) != "active":
            contract[k["customerId"]] = k["status"]
    cust = [
        [c["branch"][0], round(c["lon"], 4), round(c["lat"], 4), machines[c["id"]],
         sum(1 for x in V.get(c["id"], []) if x["date"] >= "2025-12-01"),
         {"active": 1, "lapsed": 2}.get(contract.get(c["id"]), 0)]
        for c in C.values() if c.get("lat") is not None and not c.get("duplicateOf")
    ]
    stops = []
    for s in S:
        c, p = C[s["customerId"]], s.get("expectedPart")
        stops.append(dict(
            id=s["id"], d=int(s["date"][-2:]), slot=s["slot"], b=s["branch"][0], lon=c["lon"], lat=c["lat"],
            pc=c["postcode"], name=c["name"], city=c["city"], tech=s["technicianId"], p=s["priority"], t=s["type"],
            st=s["status"], part=p, partName=P[p]["name"] if p in P else None,
            stock=P[p]["stock" + s["branch"]] if p in P else None))
    hv = V.get(HOTEL, [])
    mach = []
    for m in (m for m in M if m["customerId"] == HOTEL):
        vs = [x for x in hv if x["machineId"] == m["id"]]
        mach.append(dict(id=m["id"], type=m["type"], brand=m["brand"], year=int(m["installedOn"][:4]), loc=m["location"],
                         br12=sum(1 for x in vs if x["type"] == "breakdown" and x["date"] >= "2025-12-01"), visits=len(vs)))
    ghosts = [dict(date=x["date"], type=x["type"], sym=x["frenchSymptom"]) for x in hv if not x["machineId"]]
    return dict(
        cust=cust, stops=stops,
        techs={t: (T[t]["firstName"] + " " + T[t]["lastName"], T[t]["branch"]) for t in T},
        hotel=dict(name=C[HOTEL]["name"], city=C[HOTEL]["city"], machines=mach, ghosts=ghosts, total=len(hv)))


def main():
    data = build_data()
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        (tmp / "data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        (tmp / "app.js").write_text((OUT / "app.js").read_text())
        subprocess.run(["npx", "--yes", "esbuild@0.24.0", str(tmp / "app.js"), "--bundle", "--minify", "--format=iife",
                        "--loader:.json=json", f"--outfile={tmp / 'bundle.js'}", "--log-level=warning",
                        f"--alias:three={ROOT / 'node_modules/three'}"], check=True, cwd=ROOT)
        js = (tmp / "bundle.js").read_text().replace("</script", "<\\/script")
    font = base64.b64encode((ROOT / "public/brand/geist.woff2").read_bytes()).decode()
    html = (OUT / "shell.html").read_text().replace("__FONT__", font).replace("<script>__JS__</script>", f"<script>{js}</script>")
    (OUT / "index.html").write_text(html)
    print(f"{len(data['cust'])} customers, {len(data['stops'])} stops, "
          f"{len(data['hotel']['machines'])} hotel machines, {len(data['hotel']['ghosts'])} visits without a machine")


if __name__ == "__main__":
    main()
