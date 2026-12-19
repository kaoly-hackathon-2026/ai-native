# D · Voice

**Folders**: `lib/voice/`, `app/api/report/`, `app/api/transcribe/`, `tests/voice/`

## To do
Merge `understand` and `POST /api/report` first, package C needs them.
1. **`transcribe`**: iPhone (mp4) and Android (webm) audio to text, French or English. Voxtral through `mistral().audio.transcriptions.complete`, with `language` and up to 100 `contextBias` words: brands, machine types, part names.
2. **`understand`**: text plus context (customer, their machines, compatible parts, expected part) to a `Report`, through `askStructured`.
   - Pick references **only** from the given list. Otherwise `ref: null` and the exact quote.
   - Invent nothing: duration not said = `null`. "Trois quarts d'heure" = 45.
   - **One question only**, the most useful, and only if the answer changes the invoice or the machine.
3. **`POST /api/report`**: understand, call the engine, return report and invoice. Save only after the technician confirms. An answer to a question completes the same report.
4. **`translate`**: customers' French words to English, cached.
5. **Test set**: 25 spoken sentences based on real reports, mostly French, a few English: slang, hesitations, two parts, two machines, customer absent, missing part, off-topic.
   Write the results, failures included, to `tests/voice/results.md`.
6. Provider down or model refusal: a clear error, never a fake report.

## Done when
- [ ] "Bon, la pompe était morte, je l'ai changée, j'y ai passé trois quarts d'heure, ça refait des glaçons" gives the PLAN-2026-0012 case. Its English version too
- [ ] "J'ai changé la pièce" asks the right question instead of guessing
- [ ] At least 23 of 25 sentences right, no invented reference
- [ ] Full answer under 5 s on the live site, over 10 runs
