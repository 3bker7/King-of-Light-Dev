// Move Log L1 — shared types (design: log-system-design-2026-12-01.md §2).
//
// The owner's entry shape, verbatim in structure: sequential move number ·
// Id Player · Timer · Click · From {code, name} · To {code, name} — plus the
// design's mandatory additions: the source-truth tag (D-L7), the classifier
// and rule versions (§1.6), and numeric evidence for every verdict (D-L6:
// no bare label — expected carries checks[], unexpected carries
// deviations[], unknown carries its pre-source trace).
//
// This module is pure data. Nothing here imports the engine.

/** Who produced the action. Never removed by any transform (D-L7). */
export type ActionSource = 'human' | 'script-persona' | 'bot' | 'system';

export type Verdict = 'expected' | 'unexpected' | 'unknown';

export type LogFileName = 'expected' | 'unexpected' | 'unknown';

export type UnknownReason =
  | 'no-rule'
  | 'unserializable'
  | 'eval-failed'
  | 'unknown-type';

export type Severity = 'value' | 'state' | 'law';

/** Game + real clock, as ordered (design §2.1). */
export interface MoveTimer {
  gameMonth: number;
  gameDay: number;
  gameHour: number;
  realTs: number;
}

export interface NamedEndpoint {
  code: string;
  name: string;
}

/**
 * The action as captured. `payload` must be JSON-serializable data; the
 * classifier never executes anything from it (L1 hardening: data only).
 */
export interface MoveAction {
  type: string;
  payload?: Record<string, unknown>;
  playerId: string;
  source: ActionSource;
  timer: MoveTimer;
  click?: string;
  from?: NamedEndpoint;
  to?: NamedEndpoint;
}

/**
 * The measured world around an action, in exact integer silver (D-L3).
 * `purses`: purse id -> silver balance (integers only; gold is read as
 * 100 silver and never stored separately). `counts`: named integer
 * counters (builtCount, population, stock levels, ...).
 */
export interface MeasuredState {
  purses: Record<string, number>;
  counts: Record<string, number>;
  month: number;
}

/** One evaluated rule equation, with its measured evidence (§2.2). */
export interface CheckEvidence {
  /** Check id inside the rule, e.g. "deduct == price". */
  rule: string;
  /** The full declared rule id, e.g. "build.place_theme". */
  ruleId: string;
  field: string;
  unit: 'silver' | 'count';
  expected: number;
  actual: number;
  pass: boolean;
}

/** One measured deviation (§2.3). Money deviations carry deltaSilver. */
export interface Deviation {
  field: string;
  expected: number;
  actual: number;
  /** Present iff severity === 'value': actual - expected, in silver. */
  deltaSilver?: number;
  /** Present for non-money deviations: actual - expected, in units. */
  delta?: number;
  rule: string;
  severity: Severity;
}

/** One frozen step of the pre-source fingerprint ring (§1.5). */
export interface TraceStep {
  seq: number;
  click: string;
  stateHash: string;
  month: number;
}

export interface UnknownInfo {
  reason: UnknownReason;
  /** Any raw fragment that could be captured without breaking. */
  rawHint?: string;
  preSourceTrace: TraceStep[];
  lastMeasurable: {
    treasurySilver?: number;
    population?: number;
    builtCount?: number;
  };
}

/** The common envelope of all three logs (§2.1). */
export interface MoveRecordBase {
  v: 1;
  seq: number;
  playerId: string;
  source: ActionSource;
  timer: MoveTimer;
  click: string;
  from: NamedEndpoint;
  to: NamedEndpoint;
  action: { type: string; payload?: Record<string, unknown> };
  classifier: { version: number; ruleId: string | null; ruleVersion: number | null };
  verdict: Verdict;
}

export interface ExpectedRecord extends MoveRecordBase {
  verdict: 'expected';
  checks: CheckEvidence[];
}

export interface UnexpectedRecord extends MoveRecordBase {
  verdict: 'unexpected';
  checks: CheckEvidence[];
  deviations: Deviation[];
}

export interface UnknownRecord extends MoveRecordBase {
  verdict: 'unknown';
  unknown: UnknownInfo;
}

export type MoveRecord = ExpectedRecord | UnexpectedRecord | UnknownRecord;

/** The sink statute (D-L4): a sink may throw; the record is then dropped
 *  and counted, and play is never broken. */
export interface LogSink {
  write(file: LogFileName, record: MoveRecord): void;
}

/** Reconciliation counters (D-L2). Invariant, checked per slice:
 *  executed === expected + unexpected + unknown + dropped. */
export interface Reconciliation {
  executed: number;
  expected: number;
  unexpected: number;
  unknown: number;
  dropped: number;
}
