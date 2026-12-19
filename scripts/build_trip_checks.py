"""Finds scheduled return visits whose repair may already be done.

Run: uv run --with pandas python -W ignore scripts/build_trip_checks.py
Writes app-data/trip-checks.json. Rule: a scheduled Paris return (interventions_planifiees.csv, type=revisite)
whose original job (intervention_origine) already has a resolved return in the history.
The earlier report is read before flagging: it must name the part the trip is for, on the same machine.
Lyon: its history does not link a return to its original job, so this check is Paris only.
Nothing is cancelled: the app shows a notice and a person decides.
"""
import contextlib
import io
import json
from pathlib import Path

with contextlib.redirect_stdout(io.StringIO()):
    from audit_losses import read_export  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "app-data" / "trip-checks.json"

planned = read_export("interventions/interventions_planifiees.csv")
history = read_export("interventions/interventions_idf.csv").drop_duplicates("intervention_id")  # 326 duplicate rows
parts = read_export("interventions/pieces_utilisees.csv")
invoices = read_export("finance/factures_idf_sage.csv")

invoice_of = invoices[invoices.intervention_id != ""].groupby("intervention_id").numero.first().to_dict()
parts_of = parts.groupby("intervention_id").ref_piece.apply(set).to_dict()
returns = history[(history.type == "revisite") & (history.intervention_origine != "")]

paris_returns = planned[(planned.type == "revisite") & (planned.agence == "Gennevilliers")]
checks, skipped = [], 0
for p in paris_returns.itertuples():
    earlier = returns[(returns.intervention_origine == p.intervention_origine) & (returns.resultat == "resolu")]
    for r in earlier.sort_values("debut_intervention").itertuples():
        same_machine = r.equipement_id in ("", p.equipement_id)  # the machine is sometimes left blank on the report
        same_part = not p.piece_attendue or p.piece_attendue in r.compte_rendu or p.piece_attendue in parts_of.get(r.intervention_id, set())
        if not (same_machine and same_part):
            skipped += 1
            continue
        checks.append(dict(
            stopId=p.planif_id, originId=p.intervention_origine, earlierVisitId=r.intervention_id,
            earlierDate=r.debut_intervention[:10], earlierTechnicianId=r.technicien, outcome="resolved",
            invoiceNumber=invoice_of.get(r.intervention_id), frenchReport=r.compte_rendu))
        break

OUT.write_text(json.dumps(dict(branches=["Paris"], parisReturns=len(paris_returns), checks=checks), ensure_ascii=False, indent=1), encoding="utf-8")
invoiced = sum(c["invoiceNumber"] is not None for c in checks)
print(f"Paris scheduled returns: {len(paris_returns)}")
print(f"Already repaired by an earlier resolved return: {len(checks)}, of which invoiced: {invoiced}")
print(f"Earlier resolved returns set aside after reading the report: {skipped}")
print("Lyon: returns are not linked to their original job, Paris only")
