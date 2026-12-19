"""Turns the raw exports into compact files for the app (app-data/).

Run: uv run --with pandas python -W ignore scripts/build_app_data.py
Reuses the parsing of audit_losses.py: duplicates removed, mixed dates, French numbers.
"""
import contextlib
import hashlib
import io
import json
import re
import secrets
import unicodedata
import urllib.request
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

OUT = Path(__file__).resolve().parent.parent / "app-data"
SHARDS = 64  # same value in lib/data.ts
BRANCH = {"Gennevilliers": "Paris", "Vénissieux": "Lyon"}
VISIT = {"depannage": "breakdown", "revisite": "return", "preventive": "preventive", "controle_etancheite": "leak_check", "installation": "installation", "visite_devis": "quote_visit"}
OUTCOME = {"resolu": "resolved", "piece_a_commander": "part_needed", "non_resolu": "unresolved", "devis_a_faire": "quote_needed"}
STOP_STATUS = {"en_cours": "in_progress", "planifiee": "scheduled", "en_attente_piece": "waiting_for_part"}
CONTRACT_STATUS = {"actif": "active", "échu non renouvelé": "lapsed", "résilié": "cancelled"}
MACHINE = {
    "Chambre froide positive": "Cold room", "Chambre froide négative": "Freezer room", "Cellule de refroidissement": "Blast chiller",
    "Vitrine réfrigérée": "Refrigerated display", "Machine à glaçons": "Ice machine", "Armoire réfrigérée": "Refrigerated cabinet",
    "Lave-vaisselle à capot": "Hood dishwasher", "Saladette / table réfrigérée": "Refrigerated prep table", "Groupe de condensation": "Condensing unit",
    "Four mixte": "Combi oven", "Hotte d'extraction": "Extraction hood", "Fourneau / plaque": "Range cooker"}
LOCATION = {"cour": "yard", "comptoir": "counter", "cave": "cellar", "laboratoire": "prep kitchen", "salle": "dining room", "sous-sol": "basement", "réserve": "storeroom",
            "toit (groupe)": "roof", "arrière-boutique": "back of shop", "cuisine": "kitchen"}
SEGMENT = {"restaurant indépendant": "Restaurant", "restaurant": "Restaurant", "café-bar-brasserie": "Café and bar", "boulangerie-pâtisserie": "Bakery", "restauration rapide": "Fast food",
           "restauration": "Catering", "supérette / commerce alimentaire": "Food shop", "supérette": "Food shop", "restauration collective": "Canteen", "hôtel": "Hotel",
           "traiteur / laboratoire": "Caterer", "traiteur": "Caterer", "": "Other"}
PART = {"COMP": "Compressor", "VEVAP": "Evaporator fan", "VCOND": "Condenser fan", "REGUL": "Electronic controller", "SONDE": "Temperature probe", "THERM": "Thermostat", "JOINT": "Door gasket",
        "RESIS": "Defrost heater", "DETEN": "Expansion valve", "FILTR": "Filter drier", "FLUID": "Refrigerant (kg)", "POMPE": "Drain pump", "ELECV": "Water inlet valve", "CONTA": "Contactor",
        "CONDO": "Start capacitor", "BRAS": "Wash arm", "SURCH": "Boiler", "GENVA": "Steam generator", "CHARN": "Door hinge", "MOTEX": "Extraction motor"}


def write(name, content):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if "/" not in name:
        print(f"{name:20s} {path.stat().st_size/1e6:6.2f} MB")


def iso(d):
    return None if pd.isna(d) else d.strftime("%Y-%m-%d")


def or_none(x):
    return None if x is None or x == "" or (isinstance(x, float) and np.isnan(x)) else x


def download(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def simplify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)


# ---------- Customers ----------
ci = read_export("crm/clients_idf_sellsy.csv")
cl = read_export("crm/clients_lyon_ebp.csv", lyon=True)
planned = read_export("interventions/interventions_planifiees.csv")
# The schedule has proper-case names, EBP often shouts in capitals.
names = dict(zip(planned.client_ref, planned.client_nom))
customers = [dict(id=r.id_client, name=names.get(r.id_client, r.raison_sociale), branch="Paris", segment=SEGMENT[r.segment.lower()], address=r.adresse, postcode=r.code_postal, city=r.ville)
             for r in ci.itertuples()]
customers += [dict(id=r["Code"], name=names.get(r["Code"], r["Nom"]), branch="Lyon", segment=SEGMENT[r["Catégorie"].lower()], address=r["Adresse 1"], postcode=r["CP"], city=r["Ville"])
              for _, r in cl.iterrows()]

# Duplicate Sellsy accounts (CLI-30xxx) point to the original customer.
# Proof: the repaired machine belongs to the other account, or same address, SIRET or phone with a single candidate.
original = {}
v = I[I.appareil.ne("")]
owner = v.appareil.map(machines.client_ref)
original.update(zip(v.client[owner.ne(v.client)], owner[owner.ne(v.client)]))
is_copy = ci.id_client.str.startswith("CLI-30")
proofs = [ci.adresse.map(simplify) + ci.code_postal, ci.siret.map(simplify), ci.telephone.map(simplify) + ci.code_postal]
for proof in proofs:
    candidates = ci[~is_copy & proof.map(len).gt(5)].groupby(proof).id_client.apply(list).to_dict()
    for copy, value in zip(ci.id_client[is_copy], proof[is_copy]):
        found = candidates.get(value, [])
        if copy not in original and len(found) == 1:
            original[copy] = found[0]
for c in customers:
    c["duplicateOf"] = original.get(c["id"])
print(f"Duplicate accounts linked: {len(original)} / {is_copy.sum()}")
planned["client_ref"] = planned.client_ref.replace(original)
I["client"] = I.client.replace(original)

centres = {}
for kind in ("commune-actuelle", "arrondissement-municipal"):
    for c in download(f"https://geo.api.gouv.fr/communes?type={kind}&fields=codesPostaux,centre,population&format=json"):
        population = c.get("population") or 0
        for postcode in c.get("codesPostaux", []):
            if c.get("centre") and (kind != "commune-actuelle" or postcode not in centres or population > centres[postcode][2]):
                centres[postcode] = (*c["centre"]["coordinates"][::-1], population)

wanted = set(planned.client_ref)
cache = OUT / "positions.json"
positions = json.loads(cache.read_text()) if cache.exists() else {}
todo = [c for c in customers if c["id"] in wanted and c["id"] not in positions]
if todo:  # one grouped request: the service limits the number of calls
    sep = "----brevane"
    table = pd.DataFrame(todo)[["id", "address", "postcode"]].to_csv(index=False)
    body = "".join(f'--{sep}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{x}\r\n' for k, x in [("columns", "address"), ("postcode", "postcode")])
    body += f'--{sep}\r\nContent-Disposition: form-data; name="data"; filename="a.csv"\r\nContent-Type: text/csv\r\n\r\n{table}\r\n--{sep}--\r\n'
    request = urllib.request.Request("https://data.geopf.fr/geocodage/search/csv", body.encode(), {"Content-Type": f"multipart/form-data; boundary={sep}"})
    with urllib.request.urlopen(request, timeout=50) as answer:
        found = pd.read_csv(answer, dtype=str, keep_default_na=False)
    for r in found.to_dict("records"):
        reliable = float(r["result_score"] or 0) >= 0.8 and r["result_postcode"] == r["postcode"]
        positions[r["id"]] = [float(r["latitude"]), float(r["longitude"])] if reliable else None
unknown = set()
for c in customers:
    p = positions.get(c["id"])
    c["approximatePosition"] = not p
    if not p:
        if c["postcode"] not in centres:
            unknown.add(c["postcode"])
        lat, lon = centres.get(c["postcode"], (48.93, 2.29) if c["branch"] == "Paris" else (45.70, 4.89))[:2]
        h = hashlib.sha1(c["id"].encode()).digest()  # small stable offset, so that dots do not overlap
        p = (lat + (h[0] / 255 - 0.5) * 0.012, lon + (h[1] / 255 - 0.5) * 0.016)
    c["lat"], c["lon"] = round(p[0], 5), round(p[1], 5)
write("positions.json", positions)
write("customers.json", customers)
print(f"Unknown postcodes: {len(unknown)}; exact addresses in the schedule: {sum(bool(positions.get(c)) for c in wanted)} / {len(wanted)}")

# ---------- Machines ----------
token_file = OUT / "tokens.json"
tokens = json.loads(token_file.read_text()) if token_file.exists() else {}
kg = to_number(machines.charge_kg.str.replace("kg", "", case=False))
installed, checked = mixed_date(machines.date_mise_en_service), mixed_date(machines.dernier_controle_etancheite)
rows = []
for i, r in machines.iterrows():
    tokens.setdefault(i, secrets.token_urlsafe(9))
    rows.append(dict(id=i, token=tokens[i], customerId=r.client_ref, type=MACHINE[r.type], brand=r.marque, model=r.modele, installedOn=iso(installed[i]), refrigerant=or_none(r.fluide),
                     chargeKg=or_none(float(kg[i])), contractId=or_none(r.contrat_id), lastLeakCheck=iso(checked[i]), location=LOCATION[r.localisation]))
write("tokens.json", tokens)
write("machines.json", rows)

# ---------- Contracts, team, parts ----------
rows = []
for i, r in contracts.iterrows():
    last = pd.to_datetime(r.dernier_renouvellement) if r.dernier_renouvellement else r.debut
    rows.append(dict(id=i, customerId=r.client_ref, plan=r.formule, startsOn=iso(r.debut), endsOn=iso(r.fin) if r.fin.year < 2100 else None, status=CONTRACT_STATUS[r.statut],
                     renewal="express" if r.reconduction == "expresse" else "automatic", yearlyPrice=float(r.prix), nextRenewalOn=iso(last + pd.DateOffset(years=1)) if r.statut == "actif" else None))
write("contracts.json", rows)

hr = read_export("rh/salaries.csv")
team = hr[hr.service.eq("Technique") & hr.date_sortie.eq("")]
write("technicians.json", [dict(id=r.matricule, firstName=r.prenom, lastName=r.nom, branch=BRANCH[r.site], skill="kitchen" if "cuisine" in r.poste else "refrigeration") for r in team.itertuples()])

warehouse = read_export("stock/stock_magasins.csv").set_index("ref")
write("parts.json", [dict(ref=i, name=f"{PART[r.famille]}{f' {r.marque}' if r.marque else ''} {i.rsplit('-', 1)[1]}", frenchName=r.libelle.strip(), family=r.famille, brand=or_none(r.marque),
                          purchasePrice=float(r.prix_achat_ht), salePrice=float(r.prix_vente_ht),
                          stockParis=int(warehouse.stock_gennevilliers.get(i, 0)), stockLyon=int(warehouse.stock_venissieux.get(i, 0))) for i, r in cat.iterrows()])
vans = {}
for r in read_export("stock/stock_vehicules.csv").itertuples():
    if float(r.quantite) > 0:
        vans.setdefault(r.technicien, {})[r.ref] = float(r.quantite)
write("vans.json", vans)
# What a van holds above its kit target: the only units a colleague may give without breaking their kit (scripts/hidden_findings.py).
spare = {}
for r in read_export("stock/stock_vehicules.csv").itertuples():
    if int(r.quantite) > int(r.quantite_cible_kit):
        spare.setdefault(r.technicien, {})[r.ref] = int(r.quantite) - int(r.quantite_cible_kit)
write("van-spare.json", spare)

# ---------- Stops ----------
write("stops.json", [dict(id=r.planif_id, date=r.date_prevue, slot=r.creneau_prevu, branch=BRANCH[r.agence], customerId=r.client_ref, machineId=r.equipement_id, type=VISIT[r.type],
                          priority=r.priorite, technicianId=r.technicien, status=STOP_STATUS[r.statut], expectedPart=or_none(r.piece_attendue), originId=or_none(r.intervention_origine), frenchNote=r.notes_dispatch)
                     for r in planned.itertuples()])

# ---------- Past visits, sharded by customer ----------
symptoms = pd.concat([a.drop_duplicates("intervention_id").set_index("intervention_id").symptome_client, b.set_index("N° bon")["Panne signalée"]])
used = parts.groupby("intervention_id").ref_piece.apply(list).to_dict()
shards = [{} for _ in range(SHARDS)]
for r in I[I.statut.ne("annulee")].sort_values("date", ascending=False).itertuples():
    shard = int(hashlib.sha1(r.client.encode()).hexdigest(), 16) % SHARDS
    shards[shard].setdefault(r.client, []).append(dict(
        id=r.id, machineId=r.appareil or None, customerId=r.client, date=iso(r.date), type=VISIT[r.type], frenchSymptom=symptoms.get(r.id, ""),
        outcome="customer_absent" if r.statut == "client_absent" else OUTCOME[r.resultat], frenchReport=r.texte, parts=used.get(r.id, [])))
for n, shard in enumerate(shards):
    write(f"visits/{n}.json", shard)
print("Customers", len(customers), "| machines", len(machines), "| technicians", len(team), "| stops", len(planned), "| past visits", sum(len(x) for s in shards for x in s.values()))
