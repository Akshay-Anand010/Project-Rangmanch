import { produceEpisode } from "@/lib/director";
import { loadAudioDurations } from "@/lib/audioDurations";
import { runEvals } from "@/lib/evals";

export const dynamic = "force-dynamic";

export default function EvalsPage() {
  const rundown = produceEpisode(new Date(), loadAudioDurations());
  const report = runEvals(rundown);
  return (
    <div className="grid gap-5">
      <header>
        <p className="kicker font-sans-ui">Ship blockers</p>
        <h1 className="text-3xl mt-1">Episode 1 eval board</h1>
        <p className="text-[#3d3832]">
          {report.pass ? "All ship-blocker evals passed." : "One or more evals failed."} Ran{" "}
          {new Date(report.ranAt).toLocaleString("en-IN", { timeZone: "Asia/Calcutta" })} IST.
        </p>
      </header>
      <div className="grid md:grid-cols-2 gap-3">
        {report.results.map((r) => (
          <article key={r.id} className="bg-white border border-[#d8cfc0] rounded-[14px] p-4">
            <div className="font-sans-ui text-[11px] uppercase tracking-wider" style={{ color: r.pass ? "#166534" : "#9c4221" }}>
              {r.pass ? "Pass" : "Fail"} · {r.id}
            </div>
            <h2 className="text-lg mt-1">{r.name}</h2>
            <p className="text-sm text-[#3d3832]">{r.detail}</p>
            {r.blockers.length > 0 && (
              <ul className="font-sans-ui text-[12px] text-[#7f1d1d]">
                {r.blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
      <p className="font-sans-ui text-[13px] text-[#6b645a]">
        Duration {Math.round(rundown.durationSec / 60)} min · Director {Math.round(rundown.airtime.director)}s ·
        Kavita {Math.round(rundown.airtime.kavita)}s · Sameer {Math.round(rundown.airtime.sameer)}s · Aditya {Math.round(rundown.airtime.aditya)}s ·
        Neelam {Math.round(rundown.airtime.neelam)}s
      </p>
    </div>
  );
}
