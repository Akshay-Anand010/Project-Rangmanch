# Rangmanch

Four original fictional experts sit together at a **newsroom debate desk** and **speak conversational UP Hindi** (Awadh / Purvanchal / Braj as fits each seat). Episode 1 is the Yogi Adityanath / Amit Shah **center–state tension inside the BJP**, never performed as those men. Illustrated humans, not living-politician likenesses: **Wav2Lip-class lip sync**, blink, head turns, listening gaze. Human-paced voiced lines, not broadcast TTS. Not a text dump.

This is P0–P1: constitutions, a shared evidence index, a debate director, Hindi TTS stems, a TV-floor UI, and ship-blocker evals. It is **AI-generated commentary**, not an election advertisement.

**Architecture (public, no secrets).** A standalone HTML map of the four panelists, the director, RAG, Azure Neural TTS SKUs, and Wav2Lip-256 lives at [`docs/index.html`](docs/index.html). After GitHub Pages is on: [akshay-anand010.github.io/Project-Rangmanch](https://akshay-anand010.github.io/Project-Rangmanch/).

## Open locally

```bash
npm install
npm run produce   # writes public/episode-1.json and runs evals
pip install -r requirements-voices.txt
FORCE_VOICES=1 npm run voices   # phrase-level UP-belt Hindi TTS + breath/pace into public/audio/ep01
npm run produce   # again, to stamp real clip lengths
pip install -r requirements-talking.txt
npm run talking -- --beats all            # Wav2Lip-256 ONNX talk clips for every beat
npm run mix-film                          # overlapping mix + lip-synced /watch film
npm run dev       # http://127.0.0.1:3000  — desk: चलाएँ. Full film: /watch
```

On this machine the signed-in editor is a **simulated** viewer (`Dev Viewer`). The published private app uses Cursor sign-in.

## What is in the box

| Path | Role |
| --- | --- |
| `src/data/constitutions.ts` | Character constitutions |
| `src/data/prompt-packs.ts` | Per-persona prompt packs |
| `src/data/evidence.ts` | Sources, fact table, passages |
| `src/data/beats-ep01.ts` | Episode 1 beats (cite-bound) |
| `src/lib/rag.ts` | Stance-aware retrieve |
| `src/lib/director.ts` | Rundown clock, airtime, script |
| `src/lib/evals.ts` | Factuality, persona, scrutiny, disclosure |

Characters: Dr. Kavita Banerjee (left), Sameer Khanna (center), Dr. Aditya Sharma (right), Neelam Verma (local geography). Original illustrated humans at the desk. Lip-sync is the published **wav2lip-onnx-256** model (Linly-Talker 256 checkpoint). Speech is the UP-belt Hindi stems. The ARTPARK Vaani checkpoint is ASR, not a talking-head, and is not used for visemes. No generated faces of living politicians.

## License

MIT. No secrets or API keys in this repository.
