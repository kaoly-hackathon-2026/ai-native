# I · Verification

**Folders**: `tests/journeys/`, targeted fixes elsewhere, telling package H.
Think like the jury's agents, who look for fakes, then like a judge in a hurry. **Preferably a fresh session that built nothing.**

## To do
1. **Live journeys**, private window, desktop and phone: demo, way into the app, QR code, report, invoice, suggestion, office, map, Monday message.
2. **Hunt for fakes**: number of trips or lines on the demo that the planning code does not give, hard-coded amount, fake delay, dead button, disguised fallback, page that only works for the reference cases. Try 10 other stops at random.
3. **Figures**: every number on screen, in the README or the pitch is found in a script.
4. **Misuse**: microphone refused, absurd sentence, angry customer, double tap, network cut, two visitors at once, call limit reached.
5. **Security**: no key in the code or git history, nothing internal on the QR page, routes validated.
6. **Repo**: clean history, author identities only, tools mentioned only in `ORCHESTRATION.md`.
7. `python3 scripts/check_submission.py --url <URL>`

## Done when
- [ ] Issues sorted: blocking, annoying, later. No blocking one left
- [ ] Every fix rechecked on the live site, not only locally
