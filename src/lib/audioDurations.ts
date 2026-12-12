import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function loadAudioDurations(): Record<string, number> {
  const p = join(process.cwd(), "public/audio/ep01/durations.json");
  if (!existsSync(p)) return {};
  const rows = JSON.parse(readFileSync(p, "utf8")) as { id: string; durationSec: number }[];
  return Object.fromEntries(rows.map((r) => [r.id, r.durationSec]));
}
