# Where to find every asset of the prompt

Branch: `video/astra-assets` of https://github.com/kaoly-hackathon-2026/ai-native (read this branch, not `main`). Paths are from the repo root.

| The prompt says | Where it is |
|---|---|
| The attached video | `docs/video/reference/reference.mp4` (notes: `docs/video/reference-style.md`) |
| `video_music.mp3` | repo root, `video_music.mp3` |
| Rules and figures | `AGENTS.md`, `docs/key-figures.md` |
| Moodboard and rules | `docs/moodboard/README.md`, `docs/moodboard/board.html` |
| Moodboard images (study only, never show) | `docs/moodboard/references/` (7 images) |
| Voice script with times | `docs/video/voiceover.md` |
| Where the price comes from | `docs/video/pricing.md` |
| Logos, snowflake, icons (SVG and PNG) | `public/brand/` : `logo*.svg/png`, `mark*.svg/png`, `icon.svg/png`, `cover.png` |
| Geist font | `public/brand/geist.woff2` |
| App icons and share image | `app/icon.svg`, `app/apple-icon.png`, `app/opengraph-image.png` |
| Colours | `app/globals.css` |
| UI pieces to copy | `components/ui/` |
| 3D ice machine | `components/machine/` (`MachineViewer.tsx`, `models.ts`, `kit.ts`) |
| Product sounds to port | `lib/sound.ts` |
| Screens `/app`, `/route/E097`, `/call`, `/activity`, `/office`, `/monday`, `/proof`, `/labels`, `/m/jRwXziY1RvK1` | live at https://coldflow.murte.dev; code in `app/<name>/` and `components/` (`technician/`, `activity/`, `proof/`, `scene/`, `entrance/`) |
| Machine labels | `app/labels/page.tsx` |
| Data behind the figures | `app-data/`, `scripts/` |
| Demo (never use) | `/`, `components/demo/` |

## Not in the repo
- **3D van**: no file exists (`van-model.ts` was never written). Build it in `video/`.
- **Voices**: none yet. Generate them, save in `video/voices/`.
- **ElevenLabs key**: never in the repo. Use `video/.env.local` or the secret `ELEVENLABS_API_KEY`.
- **motion-remix recipes**: external, https://github.com/MaksZeD/motion-remix (MIT).
