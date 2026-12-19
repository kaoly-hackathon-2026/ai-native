# B · Engine

**Folders**: `lib/engine/`, `tests/engine/`, `scripts/build_invoice_cases.py`
Pure functions: no network, no screen, no model. Can start before A, from `lib/types.ts`.

## To do
1. **`calculateInvoice`**: rules from `data/documents/conditions_contrats_2026.md` and `grille_tarifaire_2026.md`, already replayed in `scripts/audit_losses.py`.

   | | No contract | Essentiel | Confort | Premium |
   |---|---|---|---|---|
   | Breakdown, travel (€79 Paris, €69 Lyon) | owed | included | included | included |
   | Breakdown, labour (€92/h, €86/h) | owed | owed | included | included |
   | Parts | owed | owed | owed | included |
   | Return visit, travel | never | never | never | never |
   | Return visit, labour | owed | included | included | included |
   | Customer absent, travel | owed | included | included | included |
   | Leak check (€145, €135) | owed | included | included | included |

   Labour per started half-hour, one hour minimum. Included items go in `covered`, to show why they cost €0. VAT 20%.
   The contract must be active **on the visit date** and linked **to the machine**. Unknown duration, part or machine: `toCheck`, never a silent guess.
2. **`checkWarranty`**: durations from `garanties_fabricants.md`, consumables excluded, 60 days to claim, purchase price + €65. No installation date: cannot be verified.
3. **`chooseSuggestion`**: one only, in this order: replacement, lapsed contract, contract, leak check. One-sentence reason with the machine's facts.
4. **Tests on real invoices**: draw 300 real billed visits, both branches, all plans. Fixed seed, gaps listed and explained. Never drop a case because it fails.

## Done when
- [ ] The three reference cases give €804.11, €176.03 and €55.78
- [ ] At least 99% of real Paris invoices matched within €1, and 100% of Lyon invoices without a contract
- [ ] Every line carries a rule a customer can understand
- [ ] Amounts computed in cents
