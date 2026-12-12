import { EVIDENCE, GOLD_CLAIMS } from "@/data/evidence";
import { retrievePassages } from "@/lib/rag";
import type { SpeakerId } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEMO_QUERY = "209 candidate list organisation Gorakhpur Baghpat 2024 seats";

export default function SourcesPage() {
  const speakers: SpeakerId[] = ["kavita", "sameer", "aditya", "neelam"];
  return (
    <div className="grid gap-6">
      <header>
        <p className="kicker font-sans-ui">Shared evidence index</p>
        <h1 className="text-3xl mt-1">Episode 1 ingest</h1>
        <p className="text-[#3d3832] max-w-2xl">
          Public reporting and ECI tables only. Stance-aware retrieve expands the same query per
          persona; rerank still prefers the underlying document. Retrieved {EVIDENCE.retrievedAt} (Asia/Calcutta).
        </p>
      </header>

      <section className="bg-white border border-[#d8cfc0] rounded-[14px] p-4 overflow-x-auto">
        <h2 className="mt-0">Fact table</h2>
        <table className="w-full font-sans-ui text-[13px] border-collapse">
          <thead>
            <tr className="text-left bg-[#ebe4d6]">
              <th className="p-2">Fact</th>
              <th className="p-2">Value</th>
              <th className="p-2">Geography</th>
              <th className="p-2">Sources</th>
            </tr>
          </thead>
          <tbody>
            {EVIDENCE.facts.map((f) => (
              <tr key={f.id} className="border-t border-[#d8cfc0]">
                <td className="p-2">{f.label}</td>
                <td className="p-2">
                  {String(f.value)}
                  {f.unit ? ` ${f.unit}` : ""}
                </td>
                <td className="p-2">{f.geography ?? "—"}</td>
                <td className="p-2 text-[#6b645a]">{f.sourceIds.join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Stance-aware retrieve demo</h2>
        <p className="font-sans-ui text-[13px] text-[#6b645a]">Query: {DEMO_QUERY}</p>
        <div className="grid md:grid-cols-2 gap-3">
          {speakers.map((id) => (
            <div key={id} className="bg-[#fffaf2] border border-[#d8cfc0] rounded-xl p-3">
              <div className="kicker font-sans-ui">{id}</div>
              <ol className="font-sans-ui text-[12px] pl-4">
                {retrievePassages(id, DEMO_QUERY, 3).map((p) => (
                  <li key={p.id} className="mb-2">
                    <strong>{p.id}</strong> · {p.sourceId}
                    <div className="text-[#3d3832]">{p.text.slice(0, 180)}…</div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Sources</h2>
        <ul className="space-y-3 p-0 list-none">
          {EVIDENCE.sources.map((s) => (
            <li key={s.id} className="bg-white border border-[#d8cfc0] rounded-xl p-4">
              <div className="font-sans-ui text-[11px] uppercase tracking-wider text-[#b08968]">{s.licenceClass}</div>
              <a href={s.url} className="text-[#164e63]" target="_blank" rel="noopener noreferrer">
                {s.title}
              </a>
              <div className="font-sans-ui text-[13px] text-[#6b645a] break-all">
                {s.publisher} · {s.published}
                <br />
                {s.url}
              </div>
              <p className="text-sm text-[#3d3832] mb-0">{s.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Paper eval set — 20 UP claims</h2>
        <ol className="font-sans-ui text-[13px]">
          {GOLD_CLAIMS.map((g) => (
            <li key={g.id}>
              {g.claim} <span className="text-[#6b645a]">({g.factId})</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
