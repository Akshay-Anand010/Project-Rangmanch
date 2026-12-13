import { CONSTITUTIONS } from "@/data/constitutions";
import { PROMPT_PACKS } from "@/data/prompt-packs";

export const dynamic = "force-dynamic";

const COLORS: Record<string, string> = {
  left: "#7f1d1d",
  center: "#1e3a5f",
  right: "#3f4a28",
  local: "#92400e",
};

export default function CompanyPage() {
  return (
    <div className="grid gap-5">
      <header>
        <p className="kicker font-sans-ui">The company</p>
        <h1 className="text-3xl mt-1">Four original fictional experts</h1>
        <p className="text-[#3d3832] max-w-2xl">
          They do not impersonate living journalists or politicians. Stance is a lens on the same
          evidence index. Visuals are original illustrated humans, never likenesses of public figures.
        </p>
      </header>
      <div className="grid md:grid-cols-2 gap-4">
        {CONSTITUTIONS.map((c) => {
          const pack = PROMPT_PACKS.find((p) => p.id === c.id);
          return (
            <article key={c.id} className="bg-[#fffaf2] border border-[#d8cfc0] rounded-[14px] p-5" style={{ borderTop: `4px solid ${COLORS[c.stance]}` }}>
              <div
                className="w-11 h-11 rounded-full grid place-items-center text-white font-sans-ui font-bold text-sm mb-3"
                style={{ background: COLORS[c.stance] }}
              >
                {c.initials}
              </div>
              <p className="kicker font-sans-ui" style={{ color: COLORS[c.stance] }}>
                {c.role}
              </p>
              <h2 className="text-xl mt-1 mb-1">{c.name}</h2>
              <p className="italic text-[#6b645a] text-sm">{c.field}</p>
              <blockquote className="border-l-2 pl-3 my-3 text-[0.95rem]" style={{ borderColor: COLORS[c.stance] }}>
                {c.sampleLine}
              </blockquote>
              <p className="font-sans-ui text-[13px] text-[#3d3832]">
                <strong>Voice.</strong> {c.voice}
              </p>
              <p className="font-sans-ui text-[13px] text-[#3d3832]">
                <strong>Forbidden.</strong> {c.forbidden.join("; ")}.
              </p>
              <p className="font-sans-ui text-[13px] text-[#3d3832]">
                <strong>Concede.</strong> {c.concedeRule}
              </p>
              {pack && (
                <pre className="font-sans-ui text-[11px] whitespace-pre-wrap bg-white border border-[#d8cfc0] rounded-lg p-3 mt-3 text-[#3d3832]">
                  {pack.system}
                </pre>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
