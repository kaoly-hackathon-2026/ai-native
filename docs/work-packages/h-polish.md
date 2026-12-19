# H · The new look on every screen

**Folders**: `components/technician/`, `components/activity/`, `components/assistant/`, `app/` pages of C, E, F and G, **once O and that screen are merged**. One pull request per screen. Tell its author first.
**Input**: [`docs/moodboard/README.md`](../moodboard/README.md) and every image in [`references/`](../moodboard/references/README.md)

The home page belongs to [P](p-demo.md) and the app's entrance to [Q](q-app-entrance.md). Here we change how screens look, never what they calculate or save.

## To do
1. Screen by screen, in the order the jury meets them:
   - **technician** (reference 3): one big card for the current stop, the next one peeking out behind it, one lit area, one black button;
   - **after the report**: the invoice on a white card, the light moving from coral to green as lines are added;
   - **live activity** (reference 2): full-screen pale map, one floating panel, routes that read at a glance;
   - **phone assistant** (reference 6): the snowflake alive in the middle, then the conversation;
   - **Marion and the office** (references 1 and 7): very large figures, one decision at a time, a lot of space.
2. All pages must come from the same product: same cards, pills, light and icons, all from `components/ui/`.
3. **Three crafted moments**, only three: the voice while speaking, the invoice building line by line, the stop changing on the map.
   Short animations, reduced when the device asks for it, never hiding a real wait.
4. Empty, loading and error states: all designed.
5. Reread every text against section 7 of `AGENTS.md`. Cut whatever does not help.

## Done when
- [ ] Checked at 1440×900, 1020×800, 768×1024 and 390×844: nothing cut, no horizontal scroll
- [ ] Readable in sunlight and on a projector, usable with a keyboard
- [ ] No console error, first page in under 2 s
- [ ] Lenny and Greg approve the screenshots. **Freeze at 14:00.**
