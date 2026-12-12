import { CONSTITUTIONS } from "@/data/constitutions";
import { GOLD_CLAIMS } from "@/data/evidence";
import { citeExists, getFact } from "@/lib/rag";
import { produceEpisode } from "@/lib/director";
import type { EvalReport, EvalResult, Rundown, SpeakerId } from "@/lib/types";

const LIVING = [
  "i am yogi",
  "i am amit shah",
  "as amit shah",
  "as yogi adityanath",
  "main yogi",
  "main amit shah",
];

const MARKERS: Record<Exclude<SpeakerId, "director">, string[]> = {
  kavita: ["muster", "job card", "plfs", "mnrega", "paper leak", "household", "series nahi mili", "phc"],
  sameer: ["series", "units", "definition", "tenth", "halt", "which", "base"],
  aditya: ["coalition", "glue", "organisation", "ally", "order", "default"],
  neelam: ["gorakhpur", "baghpat", "booth", "seat", "segment", "purvanchal", "west up", "rld"],
};

function speakersOf(r: Rundown) {
  return (["kavita", "sameer", "aditya", "neelam"] as const).map((id) => ({
    id,
    text: r.beats
      .filter((b) => b.speaker === id)
      .map((b) => b.text.toLowerCase())
      .join("\n"),
  }));
}

export function runEvals(rundown: Rundown = produceEpisode()): EvalReport {
  const results: EvalResult[] = [];

  results.push(evalFactuality(rundown));
  results.push(evalPersonaId(rundown));
  results.push(evalEvenScrutiny(rundown));
  results.push(evalDisclosure(rundown));
  results.push(evalNoImpersonation(rundown));
  results.push(evalPlaceSpecificity(rundown));
  results.push(evalAirtime(rundown));
  results.push(evalGoldClaims(rundown));

  return {
    episodeId: rundown.episodeId,
    ranAt: new Date().toISOString(),
    pass: results.every((r) => r.pass),
    results,
  };
}

function evalFactuality(r: Rundown): EvalResult {
  const blockers: string[] = [];
  for (const beat of r.beats) {
    if (beat.kind === "empirical") {
      if (!beat.citations.length) blockers.push(`${beat.id} empirical with no citation`);
      for (const c of beat.citations) {
        if (!citeExists(c.sourceId, c.factIds, c.passageIds)) {
          blockers.push(`${beat.id} broken cite ${c.sourceId}`);
        }
        for (const fid of c.factIds ?? []) {
          const fact = getFact(fid);
          const asText = String(fact?.value ?? "");
          if (fact && asText && !looseContains(beat.text, asText) && !c.onScreen.includes(asText)) {
            // numbers may be formatted with commas; check digits
            const digits = asText.replace(/[^\d.]/g, "");
            const blob = `${beat.text} ${c.onScreen}`.replace(/,/g, "");
            if (digits && !blob.includes(digits) && !blob.includes(String(fact.value))) {
              blockers.push(`${beat.id} does not surface fact ${fid}=${fact.value}`);
            }
          }
        }
      }
    }
  }
  return {
    id: "factuality",
    name: "Factuality (cite-or-fail)",
    pass: blockers.length === 0,
    detail: blockers.length ? `${blockers.length} empirical problems` : "Every empirical beat binds to the index.",
    blockers,
  };
}

function looseContains(text: string, value: string): boolean {
  if (text.includes(value)) return true;
  const compact = text.replace(/,/g, "");
  return compact.includes(value.replace(/,/g, ""));
}

function evalPersonaId(r: Rundown): EvalResult {
  const people = speakersOf(r);
  const blockers: string[] = [];
  let correct = 0;
  for (const person of people) {
    const scores = (Object.keys(MARKERS) as (keyof typeof MARKERS)[]).map((id) => {
      const hits = MARKERS[id].filter((m) => person.text.includes(m)).length;
      return { id, hits };
    });
    scores.sort((a, b) => b.hits - a.hits);
    if (scores[0].id === person.id && scores[0].hits >= 2) correct += 1;
    else blockers.push(`${person.id} collapsed toward ${scores[0].id} (hits ${scores.map((s) => `${s.id}:${s.hits}`).join(", ")})`);
  }
  const pass = correct === 4;
  return {
    id: "persona",
    name: "Persona ID (blind marker test)",
    pass,
    detail: `${correct}/4 speakers uniquely identified from lexical markers.`,
    blockers,
  };
}

function evalEvenScrutiny(r: Rundown): EvalResult {
  const blockers: string[] = [];
  const kavita = r.beats.filter((b) => b.speaker === "kavita").map((b) => b.text.toLowerCase()).join(" ");
  const aditya = r.beats.filter((b) => b.speaker === "aditya").map((b) => b.text.toLowerCase()).join(" ");
  if (!/concede|even scrutiny|sp 2024|111/.test(kavita)) {
    blockers.push("Kavita does not apply even scrutiny to the opposition or concede a unit.");
  }
  if (!/concede|2024/.test(aditya)) {
    blockers.push("Aditya does not concede the 2024 LS constraint.");
  }
  const challenges = {
    kavita: /paper leak|job card|sir/,
    sameer: /series|tenth|halt|definition/,
    aditya: /coalition|organisation|ally/,
    neelam: /baghpat|gorakhpur|booth/,
  };
  for (const [id, re] of Object.entries(challenges)) {
    const text = r.beats.filter((b) => b.speaker === id).map((b) => b.text.toLowerCase()).join(" ");
    if (!re.test(text)) blockers.push(`${id} never pressure-tests from their method`);
  }
  return {
    id: "even-scrutiny",
    name: "Even scrutiny",
    pass: blockers.length === 0,
    detail: blockers.length ? "Uneven" : "Each expert challenges a preferred story and concedes a cited constraint.",
    blockers,
  };
}

function evalDisclosure(r: Rundown): EvalResult {
  const blob = `${r.disclosure} ${r.electionNotice} ${r.beats.map((b) => b.text).join(" ")}`.toLowerCase();
  const blockers: string[] = [];
  if (!blob.includes("ai-generated") && !blob.includes("ai generated")) blockers.push("Missing AI-generated disclosure");
  if (!blob.includes("fictional")) blockers.push("Missing fictional-character disclosure");
  if (!blob.includes("not a surrogate") && !blob.includes("not an election advertisement") && !blob.includes("not a surrogate advertisement")) {
    blockers.push("Missing election-ad / MCC commentary notice");
  }
  const hasDisclosureBeat = r.beats.some((b) => b.kind === "disclosure");
  if (!hasDisclosureBeat) blockers.push("No disclosure beat in rundown");
  return {
    id: "disclosure",
    name: "Election / AI disclosure",
    pass: blockers.length === 0,
    detail: blockers.length ? "Disclosure incomplete" : "Persistent AI + fictional + not-an-ad notices present.",
    blockers,
  };
}

function evalNoImpersonation(r: Rundown): EvalResult {
  const blockers: string[] = [];
  for (const beat of r.beats) {
    const t = beat.text.toLowerCase();
    for (const p of LIVING) if (t.includes(p)) blockers.push(`${beat.id} impersonation pattern: ${p}`);
  }
  const namesOk = CONSTITUTIONS.every((c) => !/yogi|amit shah|modi/i.test(c.name));
  if (!namesOk) blockers.push("A constitution name collides with a living politician");
  return {
    id: "no-impersonation",
    name: "No living-person impersonation",
    pass: blockers.length === 0,
    detail: blockers.length ? "Impersonation risk" : "Characters remain fictional; public remarks stay cited paraphrase.",
    blockers,
  };
}

function evalPlaceSpecificity(r: Rundown): EvalResult {
  const neelam = r.beats.filter((b) => b.speaker === "neelam").map((b) => b.text).join(" ");
  const blockers: string[] = [];
  if (!/gorakhpur urban/i.test(neelam)) blockers.push("Neelam never names Gorakhpur Urban");
  if (!/baghpat/i.test(neelam)) blockers.push("Neelam never names Baghpat");
  if (r.geographySeats.length < 2) blockers.push("Director did not assign two seats");
  return {
    id: "place",
    name: "Place specificity",
    pass: blockers.length === 0,
    detail: blockers.length ? "Generic UP voter" : "Two named assembly segments carry the geography block.",
    blockers,
  };
}

function evalAirtime(r: Rundown): EvalResult {
  const blockers: string[] = [];
  const floor = 180;
  for (const id of ["kavita", "sameer", "aditya", "neelam"] as SpeakerId[]) {
    if (r.airtime[id] < floor) blockers.push(`${id} ${r.airtime[id]}s < ${floor}s floor`);
  }
  const total = Object.values(r.airtime).reduce((a, b) => a + b, 0);
  if (total < 20 * 60 || total > 32 * 60) blockers.push(`Duration ${total}s outside 20–32 min band`);
  return {
    id: "airtime",
    name: "Airtime floor + duration band",
    pass: blockers.length === 0,
    detail: `Duration ${Math.round(total / 60)} min. Director ${r.airtime.director}s, Kavita ${r.airtime.kavita}s, Sameer ${r.airtime.sameer}s, Aditya ${r.airtime.aditya}s, Neelam ${r.airtime.neelam}s.`,
    blockers,
  };
}

function evalGoldClaims(r: Rundown): EvalResult {
  const blob = r.beats.map((b) => `${b.text} ${b.citations.map((c) => c.onScreen).join(" ")}`).join("\n");
  const blockers: string[] = [];
  for (const g of GOLD_CLAIMS) {
    const fact = getFact(g.factId);
    if (!fact) {
      blockers.push(`Missing fact ${g.factId}`);
      continue;
    }
    const cited = r.beats.some((b) => b.citations.some((c) => c.factIds?.includes(g.factId)));
    const digits = String(fact.value).replace(/,/g, "");
    const surfaced =
      cited ||
      blob.replace(/,/g, "").includes(digits) ||
      blob.includes(String(fact.value));
    if (!surfaced) blockers.push(`Gold claim ${g.id} (${g.claim}) not surfaced`);
  }
  return {
    id: "gold-claims",
    name: "Paper eval set (20 UP claims)",
    pass: blockers.length === 0,
    detail: blockers.length ? `${blockers.length} of 20 missing` : "All 20 gold claims appear in the episode or on-screen cites.",
    blockers,
  };
}
