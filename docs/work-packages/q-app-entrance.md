# Q · The app's entrance

**Folders**: `app/app/`, `components/Doors.tsx`, `components/Entrance.tsx`, `components/Logo.tsx`
**Branch**: `feat/app-entrance` · **Needs**: O, the end of the demo in P · **Suggested**: Fable 5.2, high effort, same agent as P

The demo tells the story, the app is the real thing. Today they share one page, so the app looks like the end of an article. Give it its own address.

## To do
1. **`/app`**: the four doors, for a judge who has five seconds. One sentence, four large choices with a real preview of each screen, and a hint on the one to try first. Reference 6 for the calm, reference 4 for the depth.
   Never a side menu, never a dashboard. A quiet link goes back to the demo.
2. **The transition**, from the demo to the app: the six arrows of the logo slide to the centre and form the snowflake, the light passes through it from coral to green, and it opens onto the app.
   - It already exists in `board.html`: start from it.
   - The app's page loads as soon as the demo starts, so it is ready by then.
3. **The same snowflake is the only loader of the product**, in `app/loading.tsx` and anywhere a page takes time. Under 300 ms of waiting, show nothing.
4. Every screen's logo leads back to `/app`, not to the demo.

## Rules
- **No fake loading.** The transition plays once and lasts at most 1.2 s, then the page appears. If the page is slow, the snowflake keeps turning until it is really there.
- It works without the transition: a direct link, the back button, reduced motion (a simple fade).
- `/app` must open in one click from a shared link: it is an address we may give to the jury.

## Done when
- [ ] From the last second of the demo to a usable screen in two clicks
- [ ] Every door shown works; the others are not on the page
- [ ] The transition is smooth on a phone and cannot be triggered twice
- [ ] Keyboard and screen reader: the focus lands on the app's title after the transition
