import { EVIDENCE } from "@/data/evidence";
import { CONSTITUTIONS } from "@/data/constitutions";
import { PROMPT_PACKS } from "@/data/prompt-packs";
import type { Passage, SpeakerId, StanceId, FactRow, SourceDoc } from "@/lib/types";

const STOP = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are",
  "that", "this", "with", "as", "by", "from", "at", "it", "be", "was", "were",
  "ki", "ke", "ka", "mein", "hai", "aur", "se", "ko", "par",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9%]+/i)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export function stanceOf(speaker: SpeakerId): StanceId | null {
  const c = CONSTITUTIONS.find((x) => x.id === speaker);
  return c?.stance ?? null;
}

export function expandQuery(speaker: SpeakerId, query: string): string {
  const c = CONSTITUTIONS.find((x) => x.id === speaker);
  const p = PROMPT_PACKS.find((x) => x.id === speaker);
  const extra = [...(c?.queryExpand ?? []), ...(p?.retrieveHints ?? [])].join(" ");
  return `${query} ${extra}`;
}

export function retrievePassages(speaker: SpeakerId, query: string, k = 5): Passage[] {
  const expanded = expandQuery(speaker, query);
  const q = new Set(tokens(expanded));
  const stance = stanceOf(speaker);
  const scored = EVIDENCE.passages.map((passage) => {
    const bag = tokens(`${passage.text} ${passage.tags.join(" ")}`);
    let overlap = 0;
    for (const t of bag) if (q.has(t)) overlap += 1;
    const stanceBoost = stance && passage.stanceHints.includes(stance) ? 1.4 : 1;
    return { passage, score: overlap * stanceBoost };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.filter((s) => s.score > 0).slice(0, k).map((s) => s.passage);
}

export function getFact(id: string): FactRow | undefined {
  return EVIDENCE.facts.find((f) => f.id === id);
}

export function getSource(id: string): SourceDoc | undefined {
  return EVIDENCE.sources.find((s) => s.id === id);
}

export function getPassage(id: string): Passage | undefined {
  return EVIDENCE.passages.find((p) => p.id === id);
}

export function citeExists(sourceId: string, factIds?: string[], passageIds?: string[]): boolean {
  if (!getSource(sourceId)) return false;
  if (factIds) for (const id of factIds) if (!getFact(id)) return false;
  if (passageIds) for (const id of passageIds) if (!getPassage(id)) return false;
  return true;
}
