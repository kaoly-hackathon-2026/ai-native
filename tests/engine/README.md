# Engine tests

`reference.test.ts` checks the three reference cases of [`contract.md`](../../docs/work-packages/contract.md) and the rules one by one.
`real-invoices.test.ts` runs the engine on 300 visits Brévane really invoiced, drawn by `scripts/build_invoice_cases.py` (seed 2026, 150 per branch, 30 per plan where they exist, the rest without a contract). No case is dropped: every gap is explained below, and the test fails if a new one appears.

## Results, within €1

| Branch | Without a contract | Essentiel | Confort | Premium | Machine not named |
|---|---|---|---|---|---|
| Paris | 59 / 60 | 30 / 30 | 30 / 30 | no invoice exists | 25 / 30 |
| Lyon | **30 / 30** | 17 / 30 | 6 / 30 | 0 / 30 | 14 / 30 |

Paris, machine named: **119 / 120 (99.2%)**. Paris has no Premium invoice at all: the plan includes everything, so there is nothing to bill.

## Why the other invoices differ

| Gap | Paris | Lyon | What happened |
|---|---:|---:|---|
| Contract ignored | 0 | 62 | Lyon billed a contract customer as if there were no contract: travel, labour or parts the contract includes. The engine is right, the customer was overcharged. Same finding as `audit_losses.py`, section 2 |
| Part missing from the parts log | 0 | 5 | The invoice carries a part that the parts log does not, on top of the contract being ignored |
| Labour forgotten | 1 | 0 | `INT-IDF-2025-04392`: a return visit outside any contract, invoiced for the part only |
| Machine not named | 5 | 16 | Nobody wrote which machine was repaired. The engine applies the customer's contract, in their favour, and puts the invoice in `toCheck`; Brévane sometimes billed it as uncovered. Only the machine can settle it: the QR code |

On the gaps where the machine is known, Brévane billed €12,642 more than the rules allow and €92 less.
