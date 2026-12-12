# Rangmanch

Four original fictional experts argue Uttar Pradesh as a 20–30 minute studio play. Episode 1 is the Yogi Adityanath / Amit Shah **center–state tension inside the BJP**, never performed as those men.

This is P0–P1: constitutions, a shared evidence index, a debate director, a readable 26-minute rundown, a studio UI, and ship-blocker evals. It is **AI-generated commentary**, not an election advertisement.

## Open locally

```bash
npm install
npm run produce   # writes public/episode-1.json and runs evals
npm run dev       # http://127.0.0.1:3000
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
