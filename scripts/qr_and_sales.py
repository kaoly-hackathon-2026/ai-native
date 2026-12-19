"""Value of one QR code per machine, and of suggestions made by the technician.
Run: uv run --with pandas python -W ignore scripts/qr_and_sales.py"""
import contextlib
import io

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import *  # noqa: F403

YEAR_AGO = EXPORT - pd.DateOffset(years=1)
title("QR code")
Y = I[(I.date >= YEAR_AGO) & I.statut.eq("terminee") & ~I.type.eq("visite_devis")]
print("Visits without an identified machine:", Y.groupby("site").appareil.apply(lambda s: round(s.eq("").mean(), 3)).to_dict(), "i.e.", int(Y.appareil.eq("").sum()), "of", len(Y))
vu = Y.appareil[Y.appareil.ne("")].nunique()
print(f"Machines seen in 12 months: {vu} / {len(machines)} ({vu/len(machines):.0%})")
print("Machines without an installation date:", int(mixed_date(machines.date_mise_en_service).isna().sum()), "| customers with 2+ machines:", f"{(machines.groupby('client_ref').size() > 1).mean():.0%}")

title("Possible suggestions on the 1-5 December visits")
pl = read_export("interventions/interventions_planifiees.csv")
active_by_customer = set(contracts.client_ref[contracts.statut.eq("actif")])
echus = set(contracts.client_ref[contracts.statut.eq("échu non renouvelé")]) - active_by_customer
D = I[I.type.eq("depannage") & (I.date >= YEAR_AGO)]
pannes_c, pannes_m = D.groupby("client").size(), D[D.appareil.ne("")].groupby("appareil").size()
age = (EXPORT - mixed_date(machines.date_mise_en_service)).dt.days / 365
kg = to_number(machines.charge_kg.str.replace("kg", "", case=False)); t = kg * machines.fluide.map(GWP) / 1000
vieux = ~(mixed_date(machines.dernier_controle_etancheite) >= YEAR_AGO)
etanch = set(machines.client_ref[(t > 5) & vieux]) - active_by_customer
f = pd.DataFrame({
    "replacement (3+ breakdowns, 10+ years)": [pannes_m.get(e, 0) >= 3 and age.get(e, 0) >= 10 for e in pl.equipement_id],
    "contract to win back": pl.client_ref.isin(echus),
    "contract to offer (3+ breakdowns, none today)": [pannes_c.get(c, 0) >= 3 and c not in active_by_customer | echus for c in pl.client_ref],
    "leak check": pl.client_ref.isin(etanch)})
print(f.sum().to_string()); print(f"Visits with at least one suggestion: {f.any(axis=1).sum()} / {len(pl)} ; excluding leak checks {f.iloc[:, :3].any(axis=1).sum()}")

title("Quotes born from a visit, or elsewhere")
k = q[q.statut.isin(["accepte", "refuse", "sans_reponse"])]
print(k.groupby("origine").agg(n=("m", "size"), signed=("statut", lambda s: round((s == "accepte").mean(), 3)), median=("m", "median")).to_string())
r = k[k.objet.str.contains("Remplacement")]
print("Replacements only:", r.groupby("origine").statut.apply(lambda s: (len(s), round((s == "accepte").mean(), 3))).to_dict())
done = I[I.statut.eq("terminee") & (I.date >= YEAR_AGO)]
print("Completed visits in 12 months:", len(done), "; quotes born from a visit:", int(((q.origine == "intervention") & (pd.to_datetime(q.date_demande) >= YEAR_AGO)).sum()))
