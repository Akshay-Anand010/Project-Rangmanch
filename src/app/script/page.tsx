import { produceEpisode, readableScript } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";

export const dynamic = "force-dynamic";

export default function ScriptPage() {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  const md = readableScript(rundown);
  return (
    <div className="grid gap-4">
      <header>
        <p className="kicker font-sans-ui">Script pack</p>
        <h1 className="text-3xl mt-1">{rundown.title}</h1>
        <p className="text-[#3d3832]">{rundown.disclosure}</p>
      </header>
      <pre className="whitespace-pre-wrap bg-white border border-[#d8cfc0] rounded-[14px] p-5 text-[15px] leading-relaxed">
        {md}
      </pre>
    </div>
  );
}
