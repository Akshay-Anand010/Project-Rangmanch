import { runEvals } from "@/lib/evals";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(runEvals(), { headers: { "cache-control": "private, no-store" } });
}
