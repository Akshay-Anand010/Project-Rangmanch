import { EVIDENCE } from "@/data/evidence";
import { retrievePassages } from "@/lib/rag";
import type { SpeakerId } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED: SpeakerId[] = ["kavita", "sameer", "aditya", "neelam"];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const speaker = url.searchParams.get("speaker") as SpeakerId | null;
  const q = url.searchParams.get("q") ?? "209 organisation seats Baghpat Gorakhpur";
  if (speaker && ALLOWED.includes(speaker)) {
    return Response.json(
      { speaker, query: q.slice(0, 200), passages: retrievePassages(speaker, q.slice(0, 200), 5) },
      { headers: { "cache-control": "private, no-store" } },
    );
  }
  return Response.json(EVIDENCE, { headers: { "cache-control": "private, no-store" } });
}
