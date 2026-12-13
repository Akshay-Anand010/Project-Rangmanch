import { EP01_BEATS } from "@/data/beats-ep01";
import { CONSTITUTIONS, DIRECTOR_CONSTITUTION } from "@/data/constitutions";
import { EVIDENCE } from "@/data/evidence";
import { citeExists } from "@/lib/rag";
import type { ActBlock, ActId, Beat, Rundown, SpeakerId } from "@/lib/types";

const ACTS: { id: ActId; title: string; clock: string; job: string }[] = [
  { id: "cold_open", title: "Cold open", clock: "0:00–1:30", job: "A concrete object. No welcome-to-the-debate." },
  { id: "frame", title: "The week’s question", clock: "1:30–3:30", job: "One sentence on screen. First-episode intros." },
  { id: "opening_marks", title: "Opening marks", clock: "3:30–6:30", job: "40–48s each. Cut anyone who campaigns." },
  { id: "data_duel", title: "Clash I — data duel", clock: "6:30–11:30", job: "Sameer tables a series. Citations on screen." },
  { id: "geography", title: "Ground geography", clock: "11:30–16:30", job: "Neelam relocates to two assembly segments." },
  { id: "values", title: "Clash II — values under evidence", clock: "16:30–21:30", job: "Jobs, order, dignity, transfer. Still cited." },
  { id: "floating_voter", title: "Floating-voter synthesis", clock: "21:30–24:30", job: "What a first-time voter in those seats hears." },
  { id: "closing", title: "Closing bets + unresolved", clock: "24:30–26:30", job: "Opinion-labelled bets. Source card. AI disclosure." },
];

const HINDI_WPM = 108;

function durationFor(text: string, kind: Beat["kind"], interrupt?: boolean, act?: ActId): number {
  const words = text.trim().split(/\s+/).length;
  let sec = Math.round((words / HINDI_WPM) * 60);
  if (kind === "disclosure") sec += 4;
  if (interrupt) sec += 2;
  if (kind === "definition") sec = Math.max(sec, 12);
  if (act === "opening_marks") sec += 2;
  else if (act === "geography") sec += 6;
  else sec += 4;
  const cap = act === "opening_marks" ? 70 : 120;
  return Math.max(10, Math.min(cap, sec));
}

function emptyAirtime(): Record<SpeakerId, number> {
  return { director: 0, kavita: 0, sameer: 0, aditya: 0, neelam: 0 };
}

export function produceEpisode(now = new Date(), audioDurations: Record<string, number> = {}): Rundown {
  const notes: string[] = [];
  const beats: Beat[] = [];

  for (const raw of EP01_BEATS) {
    for (const c of raw.citations) {
      if (!citeExists(c.sourceId, c.factIds, c.passageIds)) {
        notes.push(`Dropped or flagged missing cite on ${raw.id}: ${c.sourceId}`);
      }
    }
    if (raw.kind === "empirical" && raw.citations.length === 0) {
      notes.push(`Empirical beat ${raw.id} has no citation — director reject in a live run.`);
    }
    const durationSec = audioDurations[raw.id] ?? durationFor(raw.text, raw.kind, raw.interrupt, raw.act);
    beats.push({
      ...raw,
      durationSec,
      audioSrc: raw.audioSrc ?? `/audio/ep01/${raw.id}.mp3`,
      overlapSec: raw.interrupt ? raw.overlapSec ?? 0.65 : raw.overlapSec,
    });
  }

  const airtime = emptyAirtime();
  for (const b of beats) airtime[b.speaker] += b.durationSec;
  for (const id of Object.keys(airtime) as SpeakerId[]) {
    airtime[id] = Math.round(airtime[id] * 10) / 10;
  }

  const acts: ActBlock[] = [];
  for (const act of ACTS) {
    const slice = beats.filter((b) => b.act === act.id);
    if (!slice.length) continue;
    const startSec = acts.length ? acts[acts.length - 1].endSec : 0;
    const endSec = startSec + slice.reduce((s, b) => s + b.durationSec, 0);
    acts.push({ ...act, startSec, endSec });
  }

  for (const id of ["kavita", "sameer", "aditya", "neelam"] as SpeakerId[]) {
    if (airtime[id] < DIRECTOR_CONSTITUTION.airtimeFloorSec) {
      notes.push(`Airtime floor miss for ${id}: ${airtime[id]}s < ${DIRECTOR_CONSTITUTION.airtimeFloorSec}s`);
    }
  }
  const geoBlock = beats.filter((b) => b.act === "geography").reduce((s, b) => s + (b.speaker === "neelam" ? b.durationSec : 0), 0);
  if (geoBlock < DIRECTOR_CONSTITUTION.geographyBlockSec * 0.55) {
    notes.push(`Geography block for Neelam is thin: ${geoBlock}s (protected target ${DIRECTOR_CONSTITUTION.geographyBlockSec}s of the act).`);
  }

  const openingCaps = beats.filter((b) => b.act === "opening_marks" && b.speaker !== "director");
  for (const b of openingCaps) {
    if (b.durationSec > 60) notes.push(`Opening mark long: ${b.speaker} ${b.durationSec}s`);
  }

  const durationSec = Math.round(beats.reduce((s, b) => s + b.durationSec, 0));

  return {
    episodeId: "ep01-yogi-shah",
    title: "लेटरहेड और बूथ",
    question:
      "क्या भाजपा का 2027 का उत्तर प्रदेश नक्शा मुख्यमंत्री के चेहरे का है, या संगठन के बूथ मशीन का?",
    objectOfTheWeek: "15 नवम्बर 2026 का संयुक्त खंडन — 209 उम्मीदवारों की अफ़वाह वाली लिस्ट",
    geographySeats: [
      { id: "AC-322", name: "Gorakhpur Urban", district: "Gorakhpur" },
      { id: "AC-Baghpat", name: "Baghpat", district: "Baghpat" },
    ],
    durationSec,
    language: "बोलचाल की हिंदी — अवध / पूर्वांचल / ब्रज, देवनागरी; आँकड़ों के नाम अंग्रेज़ी में",
    disclosure:
      "This episode is AI-generated commentary performed by four original fictional experts. It is not a deepfake of any living person, not an election advertisement, and not a surrogate for any party. Empirical lines bind to public sources in the index. A human editor must sign before a public ship.",
    electionNotice:
      "Rangmanch is editorial commentary. It does not solicit votes. During an election notification period, distribution should be reviewed against MCC and advertising rules.",
    editorSignoff: {
      name: "Studio (P1 text gate)",
      role: "episode producer",
      at: now.toISOString(),
    },
    acts,
    beats,
    airtime,
    unresolved:
      "2027 की टिकट लिस्ट कौन छापता है, और मतदाता-सूची के दावे दिल्ली के ख़िलाफ़ बनेंगे या कैडर के ख़िलाफ़।",
    producedAt: now.toISOString(),
    directorNotes: [
      ...notes,
      `Constitutions loaded: ${CONSTITUTIONS.map((c) => c.name).join("; ")}.`,
      `Evidence: ${EVIDENCE.sources.length} sources, ${EVIDENCE.facts.length} facts, ${EVIDENCE.passages.length} passages.`,
      "Living politicians are never cast. Public remarks appear only as cited paraphrase.",
    ],
  };
}

export function readableScript(rundown: Rundown): string {
  const lines: string[] = [];
  lines.push(`# ${rundown.title}`);
  lines.push("");
  lines.push(`**Question.** ${rundown.question}`);
  lines.push("");
  lines.push(`**Object.** ${rundown.objectOfTheWeek}`);
  lines.push("");
  lines.push(`**Seats.** ${rundown.geographySeats.map((s) => `${s.name} (${s.district})`).join(" · ")}`);
  lines.push("");
  lines.push(`**Duration.** ${formatClock(rundown.durationSec)}`);
  lines.push("");
  lines.push(`> ${rundown.disclosure}`);
  lines.push("");
  let t = 0;
  let act = "";
  for (const beat of rundown.beats) {
    if (beat.act !== act) {
      act = beat.act;
      const block = rundown.acts.find((a) => a.id === act);
      lines.push(`## ${block?.title ?? act}`);
      lines.push("");
    }
    const who =
      beat.speaker === "director"
        ? "DIRECTOR"
        : CONSTITUTIONS.find((c) => c.id === beat.speaker)?.name ?? beat.speaker;
    const flag = beat.interrupt ? " *[interrupt]*" : "";
    const kind = beat.kind === "opinion" ? " · opinion" : beat.kind === "disclosure" ? " · disclosure" : "";
    lines.push(`**[${formatClock(t)}–${formatClock(t + beat.durationSec)}] ${who}**${flag}${kind}`);
    lines.push("");
    lines.push(beat.text);
    lines.push("");
    if (beat.citations.length) {
      for (const c of beat.citations) {
        lines.push(`- Cite: ${c.onScreen} (${c.sourceId})`);
      }
      lines.push("");
    }
    t += beat.durationSec;
  }
  lines.push("## Unresolved");
  lines.push("");
  lines.push(rundown.unresolved);
  lines.push("");
  lines.push(rundown.electionNotice);
  return lines.join("\n");
}

export function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
