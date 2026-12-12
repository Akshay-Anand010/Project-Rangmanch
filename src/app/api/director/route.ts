import { produceEpisode } from "@/lib/director";
import { runEvals } from "@/lib/evals";

export const dynamic = "force-dynamic";

export async function POST() {
  const rundown = produceEpisode();
  const evals = runEvals(rundown);
  return Response.json(
    { rundown, evals },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function GET() {
  return POST();
}
