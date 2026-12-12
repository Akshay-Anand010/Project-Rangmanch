import { produceEpisode, readableScript } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  const url = new URL(request.url);
  if (url.searchParams.get("format") === "script") {
    return new Response(readableScript(rundown), {
      headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "private, no-store" },
    });
  }
  return Response.json(rundown, { headers: { "cache-control": "private, no-store" } });
}
