// Move Log L1 — state fingerprints + the pre-source trace ring (design §1.5).
//
// A fingerprint is a short deterministic hash of the measurable state
// (purse balances + counters + month) — never the full state, never raw
// player data. The ring holds the last N steps in memory at a fixed size;
// it is written to disk ONLY when an unknown verdict freezes a copy of it
// (that freeze happens in the session, L1 keeps the ring itself pure).
//
// The chain property the teams dissect with: if a step's fingerprint does
// not follow from the previous step's measured state, that step is the
// cut point — "how did we get to just before the source" becomes a
// question answered by numbers, not by guessing (§1.5).

import type { MeasuredState, TraceStep } from './types';

/** FNV-1a 32-bit over a canonical string. Deterministic across processes. */
export function stateFingerprint(state: MeasuredState): string {
  const parts: string[] = [`m=${state.month}`];
  for (const key of Object.keys(state.purses).sort()) {
    parts.push(`p:${key}=${state.purses[key]}`);
  }
  for (const key of Object.keys(state.counts).sort()) {
    parts.push(`c:${key}=${state.counts[key]}`);
  }
  const s = parts.join('|');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export const DEFAULT_RING_CAPACITY = 200;

/** Fixed-size circular buffer of trace steps. Size never grows with the
 *  session length (L3 hardening, built here at the ring's birth). */
export class FingerprintRing {
  private readonly capacity: number;
  private readonly buf: (TraceStep | undefined)[];
  private head = 0; // next write position
  private size = 0;

  constructor(capacity: number = DEFAULT_RING_CAPACITY) {
    if (!Number.isSafeInteger(capacity) || capacity < 1)
      throw new Error('fingerprint ring: capacity must be a positive integer');
    this.capacity = capacity;
    this.buf = new Array<TraceStep | undefined>(capacity);
  }

  push(step: TraceStep): void {
    // Store a copy: the caller may reuse or mutate its object.
    this.buf[this.head] = { ...step };
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) this.size++;
  }

  /** Oldest -> newest. Returns fresh copies: a frozen snapshot attached to
   *  an unknown record can never be mutated by later pushes (the flood
   *  attack of §1.5/L3 — cheap actions cannot push a frozen trace out,
   *  because the freeze is a copy, not a view). */
  snapshot(): TraceStep[] {
    const out: TraceStep[] = [];
    const start = (this.head - this.size + this.capacity) % this.capacity;
    for (let i = 0; i < this.size; i++) {
      const step = this.buf[(start + i) % this.capacity];
      if (step) out.push({ ...step });
    }
    return out;
  }

  get length(): number {
    return this.size;
  }
}
