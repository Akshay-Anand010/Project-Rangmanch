import { writeFileSync, mkdirSync } from "node:fs";
import { produceEpisode, readableScript } from "../lib/director";
import { runEvals } from "../lib/evals";

const rundown = produceEpisode();
const evals = runEvals(rundown);
mkdirSync("public", { recursive: true });
writeFileSync("public/episode-1.json", JSON.stringify(rundown, null, 2));
writeFileSync("public/episode-1.md", readableScript(rundown));
writeFileSync("public/evals.json", JSON.stringify(evals, null, 2));
console.log(JSON.stringify({ durationSec: rundown.durationSec, airtime: rundown.airtime, evals: evals.pass }, null, 2));
if (!evals.pass) {
  console.error(evals.results.filter((r) => !r.pass));
  process.exit(1);
}
