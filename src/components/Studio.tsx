"use client";

import { useEffect, useMemo, useState } from "react";
import type { Beat, Rundown, SpeakerId } from "@/lib/types";
import { formatClock } from "@/lib/director";

const COLORS: Record<SpeakerId, string> = {
  kavita: "#7f1d1d",
  sameer: "#1e3a5f",
  aditya: "#3f4a28",
  neelam: "#92400e",
  director: "#164e63",
};

const NAMES: Record<SpeakerId, string> = {
  kavita: "Dr. Kavita Banerjee",
  sameer: "Sameer Khanna",
  aditya: "Dr. Aditya Sharma",
  neelam: "Neelam Verma",
  director: "Director",
};

const INITIALS: Record<SpeakerId, string> = {
  kavita: "KB",
  sameer: "SK",
  aditya: "AS",
  neelam: "NV",
  director: "RD",
};

export function Studio({ rundown }: { rundown: Rundown }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showCite, setShowCite] = useState(true);
  const beat = rundown.beats[idx];
  const starts = useMemo(() => {
    const s: number[] = [];
    let t = 0;
    for (const b of rundown.beats) {
      s.push(t);
      t += b.durationSec;
    }
    return s;
  }, [rundown.beats]);

  useEffect(() => {
    if (!playing) return;
    const ms = Math.max(4, beat.durationSec) * 180;
    const id = window.setTimeout(() => {
      setIdx((i) => {
        if (i >= rundown.beats.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, ms);
    return () => window.clearTimeout(id);
  }, [playing, idx, beat.durationSec, rundown.beats.length]);

  const t = starts[idx] ?? 0;
  const progress = rundown.durationSec ? (t + beat.durationSec / 2) / rundown.durationSec : 0;
  const spoken = Object.entries(rundown.airtime) as [SpeakerId, number][];
  const maxAir = Math.max(...spoken.map(([, n]) => n), 1);

  return (
    <div className="grid gap-5">
      <section className="bg-[#fffaf2] border border-[#c4b8a4] rounded-[14px] p-3 sm:p-5 shadow-[0_18px_50px_rgba(26,23,20,0.08)]">
        <p className="kicker font-sans-ui">Episode 01 · {formatClock(rundown.durationSec)}</p>
        <h1 className="text-[clamp(1.45rem,4vw,2.6rem)] leading-[1.1] mt-1 mb-2">{rundown.title}</h1>
        <p className="text-[#3d3832] text-[0.95rem] sm:text-lg max-w-3xl">{rundown.question}</p>
        <p className="font-sans-ui text-[12px] sm:text-[13px] text-[#6b645a] mt-2 sm:mt-3">
          Object: {rundown.objectOfTheWeek}
          <br />
          Seats: {rundown.geographySeats.map((s) => `${s.name}`).join(" · ")}
        </p>
      </section>

      <div className="grid lg:grid-cols-[1.4fr_0.8fr] gap-4">
        <section className="bg-white border border-[#d8cfc0] rounded-[14px] overflow-hidden">
          <div className="min-h-[280px] sm:min-h-0 sm:aspect-[16/10] bg-[#1a1714] text-[#f3eee4] relative p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex justify-between font-sans-ui text-[11px] tracking-widest uppercase text-[#c9a227]">
              <span>{beat.act.replace("_", " ")}</span>
              <span>
                {formatClock(t)}–{formatClock(t + beat.durationSec)}
                {beat.interrupt ? " · interrupt" : ""}
              </span>
            </div>
            <div className="flex gap-4 items-start">
              <div
                className="w-16 h-16 rounded-full grid place-items-center font-sans-ui font-bold shrink-0"
                style={{ background: COLORS[beat.speaker] }}
              >
                {INITIALS[beat.speaker]}
              </div>
              <div>
                <div className="font-sans-ui text-[11px] uppercase tracking-wider" style={{ color: COLORS[beat.speaker] }}>
                  {NAMES[beat.speaker]}
                  {beat.kind === "opinion" ? " · opinion" : beat.kind === "disclosure" ? " · disclosure" : ""}
                </div>
                <p className="text-[1.15rem] leading-snug mt-1">{beat.text}</p>
              </div>
            </div>
            <div>
              {beat.lowerThird && (
                <div className="inline-block font-sans-ui text-[12px] bg-[#9c4221] px-3 py-1 rounded-sm mb-2">
                  {beat.lowerThird}
                </div>
              )}
              <div className="h-1 bg-[#3d3832] rounded-full overflow-hidden">
                <div className="h-full bg-[#c9a227]" style={{ width: `${Math.min(100, progress * 100)}%` }} />
              </div>
            </div>
          </div>
          <div className="p-3 flex flex-wrap gap-2 font-sans-ui text-[13px] border-t border-[#d8cfc0]">
            <button type="button" className="px-3 py-1.5 rounded-lg bg-[#1a1714] text-white" onClick={() => setPlaying((p) => !p)}>
              {playing ? "Pause" : "Play rundown"}
            </button>
            <button type="button" className="px-3 py-1.5 rounded-lg border border-[#d8cfc0]" onClick={() => setIdx((i) => Math.max(0, i - 1))}>
              Prev
            </button>
            <button
              type="button"
              className="px-3 py-1.5 rounded-lg border border-[#d8cfc0]"
              onClick={() => setIdx((i) => Math.min(rundown.beats.length - 1, i + 1))}
            >
              Next
            </button>
            <button type="button" className="px-3 py-1.5 rounded-lg border border-[#d8cfc0]" onClick={() => setShowCite((s) => !s)}>
              {showCite ? "Hide citations" : "Show citations"}
            </button>
            <span className="self-center text-[#6b645a]">
              Beat {idx + 1} / {rundown.beats.length}
            </span>
          </div>
        </section>

        <aside className="grid gap-4 content-start">
          <div className="bg-[#fffaf2] border border-[#d8cfc0] rounded-[14px] p-4">
            <h2 className="text-base mt-0">Airtime</h2>
            <ul className="font-sans-ui text-[12px] space-y-2 p-0 m-0 list-none">
              {spoken.map(([id, sec]) => (
                <li key={id}>
                  <div className="flex justify-between">
                    <span>{NAMES[id]}</span>
                    <span>{formatClock(sec)}</span>
                  </div>
                  <div className="h-1.5 bg-[#ebe4d6] rounded-full overflow-hidden mt-1">
                    <div className="h-full" style={{ width: `${(sec / maxAir) * 100}%`, background: COLORS[id] }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          {showCite && (
            <div className="bg-white border border-[#d8cfc0] rounded-[14px] p-4">
              <h2 className="text-base mt-0">Citations this beat</h2>
              {beat.citations.length === 0 ? (
                <p className="font-sans-ui text-[13px] text-[#6b645a]">
                  {beat.kind === "opinion" || beat.kind === "disclosure" || beat.kind === "definition"
                    ? "No empirical cite required on this beat."
                    : "Uncited."}
                </p>
              ) : (
                <ul className="font-sans-ui text-[13px] space-y-2 pl-4">
                  {beat.citations.map((c, i) => (
                    <li key={`${c.sourceId}-${i}`}>
                      <div>{c.onScreen}</div>
                      <div className="text-[11px] text-[#6b645a]">{c.sourceId}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>

      <ActStrip rundown={rundown} idx={idx} starts={starts} onJump={setIdx} />

      <section className="bg-white border border-[#d8cfc0] rounded-[14px] p-4">
        <h2 className="mt-0 text-lg">Readable script</h2>
        <ol className="space-y-4 font-sans-ui text-[14px] p-0 m-0 list-none">
          {rundown.beats.map((b, i) => (
            <BeatRow key={b.id} beat={b} active={i === idx} start={starts[i]} onClick={() => setIdx(i)} />
          ))}
        </ol>
      </section>
    </div>
  );
}

function ActStrip({
  rundown,
  idx,
  starts,
  onJump,
}: {
  rundown: Rundown;
  idx: number;
  starts: number[];
  onJump: (i: number) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 font-sans-ui text-[12px]">
      {rundown.acts.map((act) => {
        const first = rundown.beats.findIndex((b) => b.act === act.id);
        const active = rundown.beats[idx]?.act === act.id;
        return (
          <button
            key={act.id}
            type="button"
            onClick={() => onJump(Math.max(0, first))}
            className={`px-3 py-2 rounded-lg border text-left ${active ? "border-[#9c4221] bg-[#fff8ee]" : "border-[#d8cfc0] bg-white"}`}
          >
            <div className="uppercase tracking-wider text-[10px] text-[#b08968]">{formatClock(starts[first] ?? 0)}</div>
            <div>{act.title}</div>
          </button>
        );
      })}
    </div>
  );
}

function BeatRow({
  beat,
  active,
  start,
  onClick,
}: {
  beat: Beat;
  active: boolean;
  start: number;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`w-full text-left rounded-lg p-3 border ${active ? "border-[#9c4221] bg-[#fff8ee]" : "border-transparent hover:bg-[#f3eee4]"}`}
      >
        <div className="text-[11px] uppercase tracking-wider" style={{ color: COLORS[beat.speaker] }}>
          {formatClock(start)} · {NAMES[beat.speaker]}
          {beat.kind === "opinion" ? " · opinion" : ""}
        </div>
        <div className="text-[#1a1714] mt-1 leading-snug">{beat.text}</div>
      </button>
    </li>
  );
}
