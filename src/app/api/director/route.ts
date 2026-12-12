import { produceEpisode } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";
import { runEvals } from "@/lib/evals";

export const dynamic = "force-dynamic";

export async function POST() {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  const evals = runEvals(rundown);
  return Response.json(
    { rundown, evals },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function GET() {
  return POST();
}
