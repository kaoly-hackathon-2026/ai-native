# F · Live activity

**Folders**: `app/activity/`, `components/activity/`, `lib/planning/`, `tests/planning/`
Replaces the scheduler's spreadsheet. No accounting here.

## To do
1. **Full-screen map**, 1-5 December, Paris / Lyon / All switch, day picker. One dot per stop, one colour per technician, urgent ones stand out. Free base map, no exposed key.
2. **Beside it, what needs a decision**, most important first:
   - waiting for a part that is in stock: "The part is in Gennevilliers. Schedule the return?";
   - nearby stops to group;
   - finished visit nobody reported;
   - breakdown just logged by the assistant.
3. **`suggestGroups`**: same area, different days or technicians. Constraints: never delay a P1, right skill, part available, 3 to 4 stops a day, no slot overlap.
   Explain each in one sentence and count **trips avoided**, not hours or euros.
4. **Accepting** updates the map, the technician's route and the slot given by the assistant.
5. **Live**: a visit reported on the phone changes on the map within 3 s. The demo's strongest moment.

## Done when
- [ ] 190 stops shown, smooth on an ordinary laptop
- [ ] Parts already in stock are found by calculation: 17 after reserving for other returns, as in `scripts/hidden_findings.py`
- [ ] No group breaks a constraint, tested on all five days
- [ ] An accepted group shows on the technician's page
