import { produceEpisode } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";
import { runEvals } from "@/lib/evals";

export const dynamic = "force-dynamic";

export async function GET() {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  return Response.json(runEvals(rundown), { headers: { "cache-control": "private, no-store" } });
}
