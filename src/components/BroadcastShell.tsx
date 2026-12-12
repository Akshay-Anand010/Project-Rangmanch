"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BroadcastShell({
  children,
  viewerLabel,
  simulated,
}: {
  children: React.ReactNode;
  viewerLabel: string;
  simulated: boolean;
}) {
  const path = usePathname();
  const floor = path === "/";

  return (
    <div className={floor ? "h-dvh overflow-hidden bg-[#07080d] text-[#f4efe6] flex flex-col" : "min-h-screen flex flex-col"}>
      <div className="disclosure-bar sticky top-0 z-30 font-sans-ui text-[11px] sm:text-[12px] px-3 sm:px-4 py-1.5 flex gap-x-4 gap-y-1 justify-between items-center">
        <span className="leading-snug font-devanagari">
          एआई-निर्मित टिप्पणी · काल्पनिक विशेषज्ञ · कोई डीपफेक नहीं · चुनाव विज्ञापन नहीं
        </span>
        <span className="opacity-80 hidden sm:inline shrink-0">
          {viewerLabel}
          {simulated ? " (यहाँ सिमुलेटेड)" : ""}
        </span>
      </div>
      {floor ? (
        <div className="absolute top-9 right-2 z-40 max-w-[46%] flex flex-wrap justify-end gap-1 font-sans-ui text-[10px] sm:text-[11px]">
          {[
            ["/", "फ़्लोर"],
            ["/company", "मंडली"],
            ["/sources", "सबूत"],
            ["/script", "पटकथा"],
            ["/evals", "मूल्यांकन"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="px-1.5 py-0.5 rounded bg-black/55 text-white no-underline border border-white/20">
              {label}
            </Link>
          ))}
        </div>
      ) : (
        <header className="border-b border-[#c4b8a4] bg-[#fffaf2]/90 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 py-2 sm:py-3 flex items-center justify-between gap-3">
            <Link href="/" className="no-underline text-inherit shrink-0">
              <div className="kicker font-sans-ui">Project Rangmanch · UP</div>
              <div className="text-lg sm:text-xl leading-tight">न्यूज़ रूम</div>
            </Link>
            <nav className="font-sans-ui text-[12px] sm:text-[13px] flex flex-wrap justify-end gap-1">
              {[
                ["/", "फ़्लोर"],
                ["/company", "मंडली"],
                ["/sources", "सबूत"],
                ["/script", "पटकथा"],
                ["/evals", "मूल्यांकन"],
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
      )}
      <main className={floor ? "flex-1 min-h-0" : "flex-1 max-w-6xl mx-auto w-full px-4 py-6"}>{children}</main>
      {!floor && (
        <footer className="font-sans-ui text-[12px] text-[#6b645a] border-t border-[#c4b8a4] px-4 py-4">
          <div className="max-w-6xl mx-auto">
            रंगमंच · मूल काल्पनिक किरदार · एक जैसी कसौटी · सार्वजनिक स्रोत · छपने से पहले इंसान का दस्तख़त।
          </div>
        </footer>
      )}
    </div>
  );
}
