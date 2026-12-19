# Task: make the coldflow.ai launch film

Make a finished **95.0-second motion design film, 1920×1080, 30 fps, H.264 + AAC**, for coldflow.ai: our product for the Kaoly Hackathon, where we turn Brévane Froid & Cuisine, a 150-person French repair company, into **Brévane 2.0**.
Work on your own from start to finish. All creative decisions are made below: do not come back with options. **Stop only once, for the ElevenLabs key (step 6).**
You have the whole repository: whenever a detail is missing here, look for it there before inventing anything.
Other, cheaper AI sessions will edit this film after you. **Making it easy to change is part of the job** (section 8).

Viewers: a jury of founders, not technical. They must get the problem in 20 seconds, feel the "wow" before 60, and want to scan the code at the end. The voice explains, the picture proves. A CEO who sees it should want it on Monday.

## 1. Read first

1. The **attached video**: our quality bar. Extract 2 frames a second and study them before designing. Take its craft (section 3), never its brand, colours or content.
2. `AGENTS.md`, then `docs/key-figures.md`. **No figure may appear in the film unless it is in this prompt or in that file.** Respect its section "Do not use".
3. `docs/moodboard/README.md` and every image in `docs/moodboard/references/`. Never show those images.
4. `docs/video/voiceover.md`: the final script, with times. `docs/video/pricing.md`: where the price comes from.
5. The live product, **https://coldflow.murte.dev**: `/app`, `/route/E097`, `/call`, `/activity`, `/office`, `/monday`, `/proof`, `/labels`, `/m/jRwXziY1RvK1`. Open each one, at 1440×900 and 390×844, and use it.
6. Its code: `app/globals.css`, `components/ui/`, `components/machine/`, `lib/sound.ts`, `public/brand/`.

**Never use the demo.** The home page `/`, the "Watch the demo" button and `components/demo/` (the `Film` component) are broken and out of scope: do not open them to copy from, do not show them, do not rebuild them, do not link to them. Every screen of the film comes from the other pages above.

## 2. Tools

- **Remotion 4** (React, TypeScript) with `@remotion/three`, in a new `video/` folder with its own `package.json`. Do not touch the app; keep `video/` out of its type check, lint and deployment. Work on a branch, never on `main`. Leave the music, voices and renders out of git.
- **Use every image and visual asset of the app, except the demo**: all of `public/brand/` (`logo.svg`, `logo-white.svg`, `mark*.svg`, `icon.svg`, and the PNG versions), `app/icon.svg`, `app/apple-icon.png`, `app/opengraph-image.png`, `public/brand/cover.png`, the machine labels of `/labels`, and the real screens of `/app`, `/route/E097`, `/call`, `/activity`, `/office`, `/monday`, `/proof` and `/m/jRwXziY1RvK1`. Before animating, list every asset and every screen you found, and the scene that uses each one. If one of them has no place in the film, say so in the final report. Do not draw a stand-in for something that already exists in the app. Not the moodboard images, not `components/demo/`.
- Reuse the real design: Geist from `public/brand/geist.woff2`, colours from `app/globals.css`, logo SVGs, the 3D ice machine from the repo (`components/machine/`); the 3D van does not exist yet: build it.
- **Rebuild each screen as separate layers** (card, line, button, figure, icon) copied from the real page, so that each can move alone. A flat screenshot that slides or zooms is a failure. Same words, same figures, same look as the live product.
- FFmpeg for the mix and checks. Python with NumPy for the sound effects.
- Everything depends on the frame number only: no CSS transitions, no clock, seeded randomness.
- The computer is an M1 with 8 GB of memory: preview at half size, render scene by scene if needed, at most 3 frames at once.

## 3. The look

**What makes the reference good, and must be here:**
- **One continuous camera.** No hard cut, no slide change. The camera flies from one object to the next, through them, or a detail grows into the next scene.
- **Real 3D space.** Screens float tilted 10 to 25 degrees and slowly turn. The camera goes from the whole screen to a macro of one button that fills the frame.
- **Shallow focus.** What matters is sharp, the edges and the background are blurred. Motion blur on every fast move.
- **A hero that guides the eye.** Theirs is the cursor. Ours is **the white van**, with a name tag reading "Laurent" and a trail of light behind it. Inside screens, a large 3D cursor or a fingertip takes over.
- **Always something moving**, and something new every 0.8 to 1.6 seconds. Fast move, then a short hold so that it can be read.
- **Tactile interface**: buttons sink, text types, boxes tick, figures roll, cards stack.

**Our world, not theirs.** Theirs is dark and neon. Ours is cold, white and calm, lit from inside:
- White, Snow `#F3F7F9`, Frost `#DCE8EE`, Ink `#0B1418`, Glacier blue `#0A66C2` for what is live. Red `#C0341D` for lost money only.
- The light runs from coral `#FCA49E` through yellow `#FBCF73` to green `#AFFDB5`, always blurred. **Coral means lost, green means kept**: the whole film goes from coral to green.
- One exception: from 14.6 s to 18.0 s the world falls to Ink. The drop brings the white back.
- The city: simple pale rounded blocks, wide streets, soft shadows, thick routes with arrows. No real buildings, no map tiles.
- Geist 500 for headings and figures, 400 for the rest. Very large figures. At most 8 words in a headline. Smallest text: 28 px on the 1080p frame, except inside a full screen shown whole.
- Refused: purple, neon, emojis, falling snow, glitch effects, stock icons, particles with no meaning, lens flares.

**Motion**: springs with almost no bounce for interface, long ease-in-out for the camera, 2 to 4 frame offsets between the parts of one element. Entrances 8 to 14 frames, exits faster. Each scene hands one object to the next.

## 4. Music and grid

**The drop is the very start of the track.** `video_music.mp3`, at the root of the repo, has a soft swell of 1.974 s, then hits at full strength.
**Place the first sample of the file at 16.026 s of the film, so that the hit lands at exactly 18.000 s.** Play it from its beginning, with no cut. Before 16.0 s there is **no music at all**: only sound effects, a low cold-room hum, and the voice.
Tempo measured on the file: 152 BPM, one beat = 0.39482 s, beat 0 = 18.000 s of the film.

| Film time | Beat | What the music does | What the picture does |
|---:|---:|---|---|
| 0.00 | | No music | The problem and its figures |
| 14.6 | | Near silence, one second | The world goes dark |
| 16.03 | | The swell begins | "Introducing coldflow.ai": the logo builds |
| 17.40 | | Top of the swell | **The logo locks** |
| **18.00** | **0** | **The drop** | White world, van, city |
| 30.63 | 32 | New phrase | The call |
| 43.27 | 64 | New phrase | Next stop, scan |
| 55.90 | 96 | **The music gets softer** | The technician speaks |
| **68.54** | **128** | **It comes back** | Approve, money |
| 81.17 | 160 | New phrase | Price |
| 93.0 | 190 | Last hit, then it empties by itself | QR code, held |

Fade the music out from 94.2 to 95.0 s. From 18.0 s on, put every entrance, click and camera stop on a beat or half beat, within one frame. Before it, follow the voice. Check these points on the waveform before animating.

## 5. The film, second by second

The day is **Tuesday 1 December 2026**, in Lyon. The stops, the machine and the amounts are real Brévane data. A small clock chip stays in a corner from 18.00 to 68.54.

### A. The problem, 0.00 to 14.60 (no music, coral)
Calm, precise, a little heavy: the viewer must **understand** each figure, so one idea at a time. Each figure appears on the word that says it.
- **0.00**: first frame already in motion: a kitchen at night drawn with simple shapes, a fridge light flickers, a white van passes. "**Brévane Froid & Cuisine**", then small: "150 people · 62 vans · 5,259 customers". Two stamps: "No hiring", "No firing".
- **3.0**: the yearly result, as a line that falls out of its frame: **−€410,000** "in 2025", and the line keeps falling in dotted coral: "2026 forecast: −€660,000".
- **6.3**: a wall of paper job slips. Almost half of them turn blank where the machine's name should be: **46%** "of Lyon visits don't say which machine was repaired".
- **10.2**: one slip comes forward. A metal compressor drops on it: "**€718 fitted**". The invoice comes out: "**€86 billed**". Small: "Job LY26-3228, 27 July 2026". Pull back: hundreds of coral drops leak from hundreds of slips and fill one figure, rolling up: **€185,000** "of finished work never billed. Every year."

### B. The pause, 14.60 to 18.00 (Ink)
- **14.60**: everything falls off the frame. Black, near silence, for one full second. The viewer must feel it.
- **15.5**: "Introducing", alone and small. The last coral drops become six streams of light, then the six arrows of the logo, and slide to the centre, as in `docs/moodboard/board.html`.
- **17.40**: the snowflake locks, the name appears with the voice. Use the real `logo-white.svg` for the finished logo, never retyped. Small: "Brévane 2.0". Almost still until the drop.

### C. Before the van leaves, 18.00 to 30.63 (white, first green)
- **18.00, the drop**: the snowflake opens, light goes from coral to green, and we burst through it above the white city at dawn. Clock: 07:30.
- Split view with two labels always visible, "Today" and "With coldflow.ai". Left: tangled coral routes. Right: clear green ones. With the voice, the figures roll: **187 trips → 135**. Small: "190 real visits, 1 to 5 December, if the office accepts every suggestion".
- **26.5**: macro on the Activity screen, three cards ticking one after the other: "Same area, one trip" · "**17 of 43** missing parts are already in the warehouse" · "**23 of 75** return visits may already be done: check before driving". The cursor presses "Accept the group".
- The back of the white van opens, a pump slides in, doors close. Tag "Laurent". The van leaves and the camera follows.

### D. The phone rings, 30.63 to 43.27
- The van drives along. A hotel lights up, its phone rings. A quick coral flash: "Today: **32%** of calls lost on Monday mornings". The camera dives into the phone: the real call screen.
- **30.90, customer voice**: live waveform, and the words written as they are spoken: "Hello? The ice machine in the back of the shop makes water, not ice. When is your technician coming?"
- **37.3**: the assistant's real answer types out, and the slot lights up on the route: "Laurent is coming today between 1:30 pm and 3:30 pm to finish a repair on the ice machine in the back of the shop." No voice for the assistant: text and a soft chime.
- **40.6**: second call, as a fast card: "New breakdown" → "Urgent" → three likely parts drop in → **"Right part in our top 3: 2 times out of 3"**. Small: "68%, on 1,535 breakdowns the model had never seen. Synthetic data". Chips: "French or English", "Voice or text".

### E. Next stop, then scan, 43.27 to 55.90
- The van stops in front of the hotel. Clock: 13:30. The technician's phone rises in front of the van with the real "next stop" card: **Grand Hôtel des Voyageurs Sud 49**, "Ice machine Frigonord", the customer's words, "Bring: Drain pump Frigonord 128", one big button. The next stop peeks out behind.
- **49.4**: the phone turns to the machine, its frame locks on the QR label, scan ping, light sweep.
- The real 3D ice machine from the repo rises out of the label and turns. Facts pin themselves to it, one per beat: "In service since 2008" · "3 breakdowns this year" · "Warranty ended in 2009" · "No contract". Headline: "Every machine remembers."

### F. Just talk, 55.90 to 68.54 (the quiet wow: give it room)
- Everything calms down. Almost empty white, one round microphone button, the fingertip presses it. It becomes a recording pill with a waveform, which stays on screen while the voice speaks.
- **58.60, technician voice**: "Pump was dead. Swapped it, forty-five minutes. It's making ice again." Each group of words leaves the waveform and flies to its place in the report, on the exact word: "Pump" → **Drain pump Frigonord 128** · "forty-five minutes" → **45 min** · "making ice again" → **Fixed**, ticked.
- **63.6**: the report folds into an invoice, line by line: "Labour **€86.00** · Drain pump **€90.03** · Travel on a return visit: **not billed** · Total excl. VAT **€176.03**". Soft bells go up, the light turns green.
- **66.4**: three quick beats: the customer signs with a finger · one suggestion, "Replace it? 18 years old, 3 breakdowns this year" → "Interested" · "Report sent to the office".

### G. The office, then the CEO, 68.54 to 81.17
- **68.54, the music comes back**: a hand presses **Approve**, and a wave of green light crosses the whole city. The same compressor as in scene A comes back, two sides: "Today **€86**" and "With coldflow.ai **€804**" (exact amount: €804.11).
- **70.5**: the office pile in 3D, cards flying to their stacks on the beat: "**2,012** reminders · **353** credit notes · **47** quotes · **259** contracts". Small: "A person approves. Files ready for Sage and EBP."
- **74.5**: one single message slides in: "Marion, three things this week." Three figures slam in, on beats: **€804,455** "chase it" · **€105,970** a year "renew it" · **€185,467** a year "bill it".
- **78.0**: three words, three shapes, one line of light through them: "**AI understands → Code calculates → A person approves**". The invoice goes through, then a stack of real invoices is checked off: "**119 of 120** real Paris invoices reproduced to within €1". Small: "Run the checks yourself: /proof".

### H. The price, 81.17 to 88.40
- A balance made of light. Left, with the voice: "coldflow.ai: **€13 per technician, per month**", which rolls into "**€9,672** for the whole first year, 62 technicians, setup included". Right, coral and much heavier: "**€185,000** leaks every year". Our side turns green and wins. Between them: "**The leak costs 19 times more**".
- A thin line crosses the frame: "€10,000: above it, the court's administrator must approve an investment". Our price stays under it, ticked.
- Three ticks: "No hiring" · "No firing" · "No migration".

### I. Try it, 88.40 to 95.00
- All the light gathers into a machine label like the ones on `/labels`. It comes to the front, flat and still.
- QR code to **`https://coldflow.murte.dev/m/jRwXziY1RvK1`**, the very ice machine of the film. Ink on white, at least 560 px, quiet margin, **no tilt, blur, light or overlay on it from 89.0 to the last frame**.
- Beside it: "**Try it yourself. Scan this machine.**" Then: "Tap Technician to see what it needs". Below: logo, `coldflow.murte.dev`, "By Lenny and Greg".

## 6. Sound

**Effects carry half of the energy: at least 90 placed sounds**, each tied to a visible event, within one frame. Build them from code, 48 kHz stereo, crisp, modern, glassy:
- Take the bell, click and swell recipes of `sound.py` in https://github.com/MaksZeD/motion-remix (MIT: credit it). That repo holds recipes, not audio files: create your own variations.
- Port the sounds of `lib/sound.ts` so that the film sounds like the product.
- Families: glass taps, soft mechanical keys, counter ticks, whooshes matched to the length of each camera move, paper, stamp, deep impact, phone ring, scan ping, van door, electric van pass, rising chimes, riser before the drop.
- At least 4 variations per repeated sound, pitch ±4%, panned to their place on screen. Pitch the bells to the key of the music. Scene A has no music, so its sounds must carry it alone: make them rich. Leave real near-silence from 14.6 to 15.5.

**Voices.** First finish the picture, timed on the script with a temporary local voice (`say` on this Mac) that never ends up in the final film. Then ask me to put `ELEVENLABS_API_KEY` in `video/.env.local`: never ask for it in the chat, never print it, never commit it. Then, following `docs/video/voiceover.md`:
- Find the voices by name in my library, then in the shared one: narrator **Ava - Eager, Helpful and Understanding**, customer **Grandfather Joe - Gentle, warm & wise**, technician **Mark - Casual and Conversational**. If one is missing, tell me: do not swap it.
- Use the endpoint that returns timestamps, and drive the words on screen of scenes D and F with them. Make 2 takes per line, keep the best. Each line must fit its window: speed 0.95 to 1.08, otherwise move the next moment in the config, never cut a word.

**Mix**: music down 9 dB under voices, 120 ms attack, 350 ms release. Voices always in front. Phone filter on the customer, 300 to 3,400 Hz. Final: −14 LUFS, −1 dBTP at most. The film must also work with the sound off.

## 7. Honesty: breaking this can disqualify us

- Exact figures only, as written here. No hours, kilometres, fuel or percentages saved. Never "guaranteed", never "€1M", never "connected to Sage".
- €185k is the leak we measured, not money we promise to recover. The price is our offer: never say that the administrator approved it.
- Show only screens and features that exist on the live product, never the demo (`/`, `components/demo/`). If a screen differs from this prompt, the live product wins: tell me in your final report.
- No raw code on screen (`null`, `POMPE-FRI-128`, `E097`). No technician is timed, scored or ranked.
- Credit the map look as our own drawing: no Google, Amazon or other brand.

## 8. Built to be changed by others

After you, smaller and cheaper models will change words, figures, timings, sounds or a single scene. They will not have this conversation. Any small change must take **one file to read and one command to run**.

- **`video/film.config.ts` holds everything that may change**: every word and figure on screen, the price, colours, scene start and end, the named moments inside each scene, the voice lines, volumes. No text, figure or time written anywhere else. Types and comments say what each value does, and a wrong value fails with a clear message.
- **One file per scene**, `video/src/scenes/A-problem.tsx` to `I-scan.tsx`, under 300 lines each. Shared pieces in `video/src/kit/`. A scene never reads another scene's file.
- **Sounds follow named moments**, not times: move `invoiceTotal` and its sound moves with it.
- **Voices are cached per line**: changing one line regenerates only that line. Keep the voice files in the repo, so that nobody needs the key to render again. Words on screen follow the timestamps file, not typed times.
- **Commands**, each in under two minutes except the last: `npm run studio`, `npm run still -- 42.5` (one image), `npm run preview -- D` (one scene, half size), `npm run scene -- D` (one scene, final quality), `npm run voices -- 6` (one line), `npm run check` (every rule of section 10 a program can test), `npm run film` (renders only the scenes that changed, joins them and adds the sound).
- **`video/AGENTS.md`, one page**: a map of the files, the commands, a recipe for each common change (a word, a figure, the price, a duration, a sound, a voice line, the QR code, a new scene), what must never change, and the known traps.
- **Prove it before you finish**: following only that page, change the price, shorten scene D by 4 beats and replace one sound. Check the result, then undo. If you had to open anything the page does not mention, fix the page.

## 9. Work in this order

1. Read, study the reference, check the beat points.
2. Set up the project, one single timeline file for picture and sound, and the shared pieces: camera, van, city, phone, cards, figures, light.
3. Full animatic, all 9 scenes, at half size. **A complete rough film comes before any polished scene.**
4. Polish in this order: F, B and the drop, C, A, G, I, D, E, H.
5. Sound effects and mix.
6. Ask for the key, generate the voices, synchronise, final render.
7. The editing guide and its proof (section 8).

Review your own work after steps 3, 4 and 6: export a still every half second as contact sheets, **look at them**, and fix what is empty, unreadable, cropped, overlapping or plain. Also look at 12 consecutive frames of each transition. Repeat until you would put it next to the reference.

## 10. Finished means

- [ ] `video/out/coldflow-film.mp4`: 95.0 s, 1920×1080, 30 fps, yuv420p, fast start, under 100 MB
- [ ] No music before 16.0, the logo is complete at 17.40 and the drop lands at 18.00, checked on the rendered file
- [ ] The QR code is decoded by a program from the frames at 89.5, 92.0 and 94.9, and its address opens
- [ ] Every headline can be read at normal speed, and a still at any second is good enough for a poster
- [ ] Every figure on screen is listed with its source in `video/FIGURES.md`
- [ ] No flat screenshot, no static second except the QR code, no hard cut
- [ ] Nothing from the demo (`/`, `components/demo/`) appears or is imported; every other image and screen of the app is used or listed as unused in the report
- [ ] `video/AGENTS.md` exists and its three trial changes worked
- [ ] Loudness and peak measured, voices clear on laptop speakers
- [ ] Also delivered: a version without voices, a 1920×1080 cover image, and the `.srt` subtitles

Finish with a short report: what you made, what you checked, what differs from this prompt. Credits for the README: Remotion, motion-remix, ElevenLabs, the music.
