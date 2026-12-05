// Move Log L1 — the session wrapper (design §1.2, §1.5, D-L2/D-L4).
//
// The pure classifier judges one action; the session owns the stream:
// the sequential move number, the fingerprint ring (frozen into unknown
// records), the sink, and the reconciliation counters. The invariant
//
//   executed === expected + unexpected + unknown + dropped
//
// holds after EVERY dispatch, by construction: every executed action is
// counted exactly once — in its verdict bucket if the sink accepted the
// record, or in `dropped` if the sink threw (the sink statute, D-L4: a
// failing sink drops the record and counts it; play is never broken).
//
// The session is deterministic: it reads no clock and no randomness.
// The same stream through two fresh sessions produces byte-identical
// record sequences (proven in the L1 gate suite).

import { classifyAction } from './classifier';
import { FingerprintRing, stateFingerprint } from './fingerprint';
import type { RuleRegistry } from './ruleRegistry';
import type {
  LogSink,
  MeasuredState,
  MoveRecord,
  Reconciliation,
  UnknownInfo,
} from './types';

export interface SessionOptions {
  sink?: LogSink;
  ringCapacity?: number;
}

export class LogSession {
  private readonly registry: RuleRegistry;
  private readonly sink?: LogSink;
  private readonly ring: FingerprintRing;
  private seq = 0;
  private lastMeasurable: UnknownInfo['lastMeasurable'] = {};
  private readonly counts: Reconciliation = {
    executed: 0,
    expected: 0,
    unexpected: 0,
    unknown: 0,
    dropped: 0,
  };

  constructor(registry: RuleRegistry, opts: SessionOptions = {}) {
    this.registry = registry;
    this.sink = opts.sink;
    this.ring = new FingerprintRing(opts.ringCapacity);
  }

  /**
   * Classify one captured action and record it. Returns the record
   * whether or not the sink accepted it (the caller may inspect the
   * verdict; the counters say whether it landed). Never throws for a
   * bad action or a throwing sink.
   */
  dispatch(rawAction: unknown, rawBefore: unknown, rawAfter: unknown): MoveRecord {
    this.seq += 1;
    this.counts.executed += 1;

    const record = classifyAction(this.registry, rawAction, rawBefore, rawAfter, {
      seq: this.seq,
      preSourceTrace: this.ring.snapshot(),
      lastMeasurable: this.lastMeasurable,
    });

    // The ring learns this step AFTER the record froze its trace: an
    // unknown record's trace is the path that LED to it, never itself.
    // The fingerprint is taken from the after-state when measurable,
    // else the before-state, else the step is skipped (nothing honest
    // to fingerprint).
    const fpState = asMeasurable(rawAfter) ?? asMeasurable(rawBefore);
    if (fpState) {
      this.ring.push({
        seq: this.seq,
        click: record.click,
        stateHash: stateFingerprint(fpState),
        month: fpState.month,
      });
      if (fpState.purses['treasury'] !== undefined || fpState.counts['population'] !== undefined || fpState.counts['builtCount'] !== undefined) {
        this.lastMeasurable = {
          ...(fpState.purses['treasury'] !== undefined ? { treasurySilver: fpState.purses['treasury'] } : {}),
          ...(fpState.counts['population'] !== undefined ? { population: fpState.counts['population'] } : {}),
          ...(fpState.counts['builtCount'] !== undefined ? { builtCount: fpState.counts['builtCount'] } : {}),
        };
      }
    }

    if (!this.sink) {
      this.counts[record.verdict] += 1;
      return record;
    }
    try {
      this.sink.write(record.verdict, record);
      this.counts[record.verdict] += 1;
    } catch {
      // Sink statute: the record is dropped and counted. Nothing else.
      this.counts.dropped += 1;
    }
    return record;
  }

  reconciliation(): Reconciliation {
    return { ...this.counts };
  }

  /** The D-L2 invariant, checked by gates and (from L4) per segment. */
  reconciles(): boolean {
    const c = this.counts;
    return c.executed === c.expected + c.unexpected + c.unknown + c.dropped;
  }
}

function asMeasurable(raw: unknown): MeasuredState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const s = raw as MeasuredState;
  if (typeof s.purses !== 'object' || s.purses === null) return null;
  if (typeof s.counts !== 'object' || s.counts === null) return null;
  if (!Number.isSafeInteger(s.month)) return null;
  for (const v of Object.values(s.purses)) if (!Number.isSafeInteger(v)) return null;
  for (const v of Object.values(s.counts)) if (!Number.isSafeInteger(v)) return null;
  return s;
}
