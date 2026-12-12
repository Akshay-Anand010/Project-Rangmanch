import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { produceEpisode, readableScript } from "../lib/director";
import { runEvals } from "../lib/evals";

function loadAudioDurations(): Record<string, number> {
  const p = "public/audio/ep01/durations.json";
  if (!existsSync(p)) return {};
  const rows = JSON.parse(readFileSync(p, "utf8")) as { id: string; durationSec: number }[];
  return Object.fromEntries(rows.map((r) => [r.id, r.durationSec]));
}

const rundown = produceEpisode(new Date(), loadAudioDurations());
const evals = runEvals(rundown);
mkdirSync("public", { recursive: true });
mkdirSync("public/audio/ep01", { recursive: true });
writeFileSync("public/episode-1.json", JSON.stringify(rundown, null, 2));
writeFileSync("public/episode-1.md", readableScript(rundown));
writeFileSync("public/evals.json", JSON.stringify(evals, null, 2));
writeFileSync(
  "public/audio/ep01/lines.json",
  JSON.stringify(
    rundown.beats.map((b) => ({
      id: b.id,
      speaker: b.speaker,
      text: b.text,
      interrupt: Boolean(b.interrupt),
      overlapSec: b.overlapSec ?? 0,
    })),
    null,
    2,
  ),
);
console.log(JSON.stringify({ durationSec: rundown.durationSec, airtime: rundown.airtime, evals: evals.pass }, null, 2));
if (!evals.pass) {
  console.error(evals.results.filter((r) => !r.pass));
  process.exit(1);
}
