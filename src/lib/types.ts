export type SpeakerId = "director" | "kavita" | "sameer" | "aditya" | "neelam";

export type StanceId = "left" | "center" | "right" | "local";

export type ClaimKind = "empirical" | "opinion" | "definition" | "disclosure";

export type ActId =
  | "cold_open"
  | "frame"
  | "opening_marks"
  | "data_duel"
  | "geography"
  | "values"
  | "floating_voter"
  | "closing";

export type LicenceClass = "public_primary" | "public_news" | "secondary_compile";

export interface Provenance {
  publisher: string;
  title: string;
  url: string;
  published: string;
  retrievedAt: string;
  licenceClass: LicenceClass;
}

export interface FactRow {
  id: string;
  label: string;
  value: string | number;
  unit?: string;
  geography?: string;
  series?: string;
  asOf: string;
  notes?: string;
  sourceIds: string[];
}

export interface Passage {
  id: string;
  sourceId: string;
  text: string;
  tags: string[];
  stanceHints: StanceId[];
  geography?: string[];
}

export interface SourceDoc extends Provenance {
  id: string;
  summary: string;
}

export interface EvidenceIndex {
  episodeId: string;
  retrievedAt: string;
  sources: SourceDoc[];
  facts: FactRow[];
  passages: Passage[];
}

export interface Constitution {
  id: SpeakerId;
  name: string;
  initials: string;
  stance: StanceId;
  field: string;
  role: string;
  values: string[];
  method: string[];
  voice: string;
  hindiEnglish: string;
  forbidden: string[];
  concedeRule: string;
  interruptRights: string[];
  queryExpand: string[];
  sampleLine: string;
}

export interface PromptPack {
  id: SpeakerId;
  system: string;
  retrieveHints: string[];
  turnLength: string;
  citationHabit: string;
  interruptGrammar: string;
}

export interface Citation {
  sourceId: string;
  factIds?: string[];
  passageIds?: string[];
  onScreen: string;
}

export interface Beat {
  id: string;
  act: ActId;
  speaker: SpeakerId;
  kind: ClaimKind;
  /** Spoken Hindi (Devanagari). This is what the floor plays, not an English essay. */
  text: string;
  /** Short TV caption under the desk. */
  caption?: string;
  durationSec: number;
  citations: Citation[];
  object?: string;
  lowerThird?: string;
  shot?: string;
  interrupt?: boolean;
  /** Seconds to overlap the previous line (banter / interrupt). */
  overlapSec?: number;
  audioSrc?: string;
}

export interface ActBlock {
  id: ActId;
  title: string;
  clock: string;
  startSec: number;
  endSec: number;
  job: string;
}

export interface Rundown {
  episodeId: string;
  title: string;
  question: string;
  objectOfTheWeek: string;
  geographySeats: { id: string; name: string; district: string }[];
  durationSec: number;
  language: string;
  disclosure: string;
  electionNotice: string;
  editorSignoff: { name: string; role: string; at: string } | null;
  acts: ActBlock[];
  beats: Beat[];
  airtime: Record<SpeakerId, number>;
  unresolved: string;
  producedAt: string;
  directorNotes: string[];
}

export interface EvalResult {
  id: string;
  name: string;
  pass: boolean;
  detail: string;
  blockers: string[];
}

export interface EvalReport {
  episodeId: string;
  ranAt: string;
  pass: boolean;
  results: EvalResult[];
}
