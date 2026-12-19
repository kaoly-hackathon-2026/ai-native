# O · The new look

**Folders**: `app/globals.css`, `components/ui/`, `docs/moodboard/board.html`
**Branch**: `feat/new-look` · **Needs**: nothing · **First and alone**: P, Q and H wait for it, so keep it small and merge it fast.
**Suggested**: Fable 5.2, high effort

The first version is clean but plain. We want a screen people remember, without losing the calm.

## Before anything
Open **every image** in [`docs/moodboard/references/`](../moodboard/references/README.md), number 1 first, then read [`docs/moodboard/README.md`](../moodboard/README.md).
The images are not in git: the README gives their folder.

## To do
1. **Colours and shapes** in `app/globals.css`: the three glow colours, rounder cards, one wide soft shadow. Existing names stay, so no screen breaks.
2. **The light**: one reusable component, coral to yellow to green, blurred, as in reference 1. Two uses:
   - around or inside a card, as atmosphere;
   - as a level from lost to kept, where a real value sets its position.
3. **The kit**: `Button` becomes a black pill, `Card` gets its depth, plus a floating panel for maps (reference 2) and a large figure with its quiet label (reference 7). Every component keeps its current props.
4. **One page to judge it**: update `board.html` with the colours, the light, a phone card and the two demo panels. Lenny approves it before P and H go far.

## Done when
- [ ] Every page already on `main` still works and already looks better, with no change in its own code
- [ ] Text reaches 4.5:1 everywhere, on the light too
- [ ] Smooth on an ordinary laptop and a phone: blur is expensive, never animate it over a full screen
- [ ] Lenny has seen the board and said yes
