# A · Foundations

**Folders**: project root, `app/layout.tsx`, `app/page.tsx`, `app/api/state`, `app/api/events`, `lib/*.ts`, `scripts/build_app_data.py`, `app-data/`

## To do
1. Next.js project, CI, deployed early.
2. `lib/types.ts` as the shared types.
3. `scripts/build_app_data.py`: customers, machines, contracts, technicians, parts, 190 stops, history. Duplicates removed, mixed dates and French numbers parsed, duplicate customer accounts linked.
4. Customer positions from the public geocoder; postcode centre when the address is not reliable.
5. Random, stable machine tokens.
6. Shared state with demo spaces and validated events.
7. Design tokens in one file, filled in from the mood board.

## Done when
- [x] The public URL opens in a private window, on desktop and phone
- [x] The three reference cases read correctly through `lib/data.ts`
- [x] 4,152 Paris and 1,229 Lyon customers, 28,580 machines, 190 stops
- [ ] An event posted on a phone with `?demo=stage` shows on the computer within 3 s: checked locally, online once Redis is linked
- [x] `npm run check` passes
