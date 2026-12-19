# Everything the film needs, on this branch

- Prompt: `docs/video/astra-prompt.md`; script `voiceover.md`; price `pricing.md`; style `reference-style.md`
- Reference video: `docs/video/reference/reference.mp4`
- Music: `video_music.mp3` (repo root)
- Moodboard and its 7 reference images (study only, never show): `docs/moodboard/` (images force-added, temporary)
- Brand: `public/brand/`, `app/icon.svg`, `app/apple-icon.png`, `app/opengraph-image.png`
- Real screens: https://coldflow.murte.dev (code in `app/`, `components/`)
- 3D ice machine: `components/machine/`. There is no 3D van file: build it in `video/`.
- ElevenLabs key: never in the repo. Put it in `video/.env.local` or the cloud secret `ELEVENLABS_API_KEY`. `.env.*` is gitignored.
- Voice takes: none yet. Commit generated ones in `video/voices/`.
