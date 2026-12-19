# Z · The customer's call, the proof, the labels

**Folders**: `app/call/`, `app/proof/`, `components/proof/`, `app/labels/`
**Branch**: one per screen: `feat/call-look`, `feat/proof-look`, `feat/labels-look` · **Account 4, after [Y](y-entrance.md)** · **Needs**: nothing
**Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

Three screens, in this order. One pull request each, merged as soon as it is better than the one online.

## 1. The call, `/call`

A restaurant owner whose display no longer cools. They want **an answer now, and a time**. Reference 6: one luminous shape, one sentence, a lot of air.

**Goes away**: a centred form, then a plain chat. **Write `CallScreen.tsx` again from an empty file**, split into small files. Keep the conversation's logic, `use-recorder.ts`, the API calls, the caller choice, the voice switch, every sentence and error with its retry.

**Before the call**
- The snowflake, large and lit, in the upper middle. The title "Call Brévane" and its sentence.
- "Calling from": the chosen business as a white card with `<IconBadge name="pin" tone="live">`, pressable to change. Under it, today's explanation in one small line.
- When the page was opened from a machine's label: that machine as a card with `<IconBadge name="cold">`, "About this machine".
- One black pill fixed at the bottom: **"Call"** with the phone icon.

**During the call: the snowflake is the assistant.** It stays at the top, smaller, and its state is said by motion, colour **and** a tag under it:
- listening to the customer: a `live` blue ring follows the real loudness, tag "Listening";
- thinking: the snowflake turns, tag "Answering…";
- speaking: three soft rings leave it, tag "Speaking".
- The words, below, as a conversation: the customer's on the right in a `live` soft bubble, the assistant's on the left in white. French stays French, with its translation small under it when the page is in English.
- **What the call produced is not a bubble. It is an object, standing out of the conversation:**
  - a time slot: **a ticket**: `<IconBadge name="calendar" tone="kept">`, the day and slot very large, the technician's first name, `<Tag tone="kept" icon="check">Confirmed in the schedule</Tag>`;
  - a breakdown logged: a card with its priority as a tag (`lost` "Urgent: a visit today", `wait` "Within 24 hours", plain "Not urgent: a visit will be planned"), "Sent to the office" with a `kept` check, then "Likely parts, and where they are": three lines, each with `<IconBadge name="box">` in the tone of where the part is (`kept` in a van or the warehouse, `wait` to order);
  - a hand-over to a person: a `wait` card, "A colleague from the after-sales team takes the call from here."
- Bottom, fixed: one large round Ink mic button in the middle (it becomes a square "Stop and send" while recording), the text field next to it ("Or type here"), and "Hang up" as a small `lost`-toned text button at the top right.

## 2. The proof, `/proof`

The page where a judge presses one button and our checks run on the server. It must look like **evidence**, not like a test log.

- One title, one sentence, and **one black pill: "Run the checks"**. While they run, the snowflake turns.
- The result first, as one sentence with a figure: **"14 of 14 checks pass"**, the count large, `text-kept` when all pass, `text-lost` otherwise, with when and how long it took on the server.
- Then the checks in their three groups (real invoices, reference cases, data traps). Each check is one line: `<Tag tone="kept" icon="check">Pass</Tag>` or `<Tag tone="lost" icon="alert">Fail</Tag>`, its title, then **expected and obtained side by side in tabular figures**. A failing line opens by itself.
- The "who does what" steps of a visit (`lib/proof/steps.ts`) as **the blue route line with one node per step**, each node tagged by who does it: "AI", "Code", "A person". This is our architecture in one picture: give it the width of the page.
- Keep every figure and sentence as the code returns it. `tests/proof/` stay green.

## 3. The labels, `/labels`

The printable QR labels a judge scans in the final.

- On screen: one sentence saying what to do ("Scan one with your phone"), then the labels as white stickers with round corners on the Snow page, each with its code, the machine's human name and the customer. The first one larger, with `<Tag tone="live">Try this one</Tag>`.
- **On paper nothing changes**: check the print preview, black on white, no light, no shadow.

## Then, if there is time: a last look at everything

Once the other accounts have merged, open every page of the built app at the four sizes. List in `tests/journeys/README.md` anything cut, pale, or off the brief, and fix what is in your folders. Run `python scripts/check_submission.py`.

## Rules

- `/call` in EN and FR through `t(…)`; no sound over the assistant's voice or while the microphone records.
- Without a Mistral key, mock the model's answer in the browser test only, and say so in the pull request. A failed answer stays visible with "Try again", and "You can also type."
- Internal codes never reach the customer's screen.

## Done when

- [ ] `/call`: "when is he coming?" ends on a ticket, and "my display no longer cools" ends on a logged breakdown with three parts, at 390×844 in EN and FR
- [ ] `/proof`: the count is read from three metres away; a forced failure is obvious
- [ ] `/labels`: prints as before
- [ ] Each checked at the four sizes; `npm run check` green; one journal line in `ORCHESTRATION.md` per screen
