import Link from "next/link";
import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export async function Chrome({ children }: { children: React.ReactNode }) {
  const identity = await getIdentity(await headers());
  const viewerLabel = identity.verified
    ? identity.kind === "key"
      ? identity.name || "API key"
      : identity.name || identity.email || "Signed-in editor"
    : "Signed out";
  const simulated = identity.verified && "simulated" in identity && identity.simulated;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="disclosure-bar sticky top-0 z-30 font-sans-ui text-[11px] sm:text-[12px] px-3 sm:px-4 py-1.5 flex gap-x-4 gap-y-1 justify-between items-center">
        <span className="leading-snug">
          AI-generated commentary · fictional experts · not a deepfake · not an election advertisement
        </span>
        <span className="opacity-80 hidden sm:inline shrink-0">
          Editor: {viewerLabel}
          {simulated ? " (simulated on this machine)" : ""}
        </span>
      </div>
      <header className="border-b border-[#c4b8a4] bg-[#fffaf2]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-2 sm:py-3 flex items-center justify-between gap-3">
          <Link href="/" className="no-underline text-inherit shrink-0">
            <div className="kicker font-sans-ui">Project Rangmanch · UP</div>
            <div className="text-lg sm:text-xl leading-tight">Studio</div>
          </Link>
          <nav className="font-sans-ui text-[12px] sm:text-[13px] flex flex-wrap justify-end gap-1">
            {[
              ["/", "Episode"],
              ["/company", "Company"],
              ["/sources", "Evidence"],
              ["/script", "Script"],
              ["/evals", "Evals"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="px-2 sm:px-3 py-1.5 rounded-lg border border-[#d8cfc0] bg-white text-[#3d3832] no-underline hover:border-[#9c4221] shrink-0"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">{children}</main>
      <footer className="font-sans-ui text-[12px] text-[#6b645a] border-t border-[#c4b8a4] px-4 py-4">
        <div className="max-w-6xl mx-auto">
          Rangmanch · original characters only · even scrutiny · public sources · human sign-off required
          before a public ship. Viewer identity is provided by Cursor sign-in on the published app.
        </div>
      </footer>
    </div>
  );
}
