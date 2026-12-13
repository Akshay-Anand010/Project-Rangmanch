# Rangmanch

Four original fictional experts sit together at a **newsroom debate desk** and **speak Hindi**. Episode 1 is the Yogi Adityanath / Amit Shah **center–state tension inside the BJP**, never performed as those men. Cartoon characters. Voiced lines. Not a text dump.

This is P0–P1: constitutions, a shared evidence index, a debate director, Hindi TTS stems, a TV-floor UI, and ship-blocker evals. It is **AI-generated commentary**, not an election advertisement.

## Open locally

```bash
npm install
npm run produce   # writes public/episode-1.json and runs evals
npm run voices    # Hindi neural TTS into public/audio/ep01 (optional regen)
npm run produce   # again, to stamp real clip lengths
npm run dev       # http://127.0.0.1:3000  — click चलाएँ; play() runs in that click (autoplay policy)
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

Characters: Dr. Kavita Banerjee (left), Sameer Khanna (center), Dr. Aditya Sharma (right), Neelam Verma (local geography). Illustrated as initials. No generated faces of living politicians.

## License

MIT. No secrets or API keys in this repository.
