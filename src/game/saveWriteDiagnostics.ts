// V3.2723/V3.2726: SAVE_KEY write-source diagnostics. In-memory ring
// only: no storage, no network, no save payload, no uid. Exists to
// explain save-size jumps (490228 -> 317968 observed live) by naming
// which path wrote, with true UTF-8 byte counts, a diagnostic
// read-back, and seq/droppedRows so ring eviction is never silent.
// Read-back is observation only: it never changes a return value.
import { SAVE_KEY } from './constants';

export type SaveWriteSource =
  | 'autosave-idle'
  | 'visibility-hidden'
  | 'beforeunload'
  | 'identity-swap-preflush'
  | 'update-guard'
  | 'identity-swap'
  | 'absence-settle'
  | 'absence-forfeit'
  | 'profile'
  | 'golden-restore'
  | 'import'
  | 'clear'
  | 'quarantine';

export type SaveReadBack = 'match' | 'mismatch' | 'error' | 'skipped';

export interface SaveWriteRow {
  seq: number;
  source: SaveWriteSource;
  beforeBytes: number | null;
  afterBytes: number | null;
  beforeChars: number | null;
  afterChars: number | null;
  ok: boolean;
  readBack: SaveReadBack;
  writeMs: number | null;
  readBackMs: number | null;
  changedTopLevelFields?: string[] | 'unavailable';
  topFieldDeltas?: { field: string; deltaChars: number }[];
  deltaMs?: number | null;
  day?: number;
  totalMonths?: number;
  population?: number;
  atMs: number;
}

export interface SaveWriteDiagnosticsMeta {
  droppedRows: number;
  lastSeq: number;
  retainedRows: number;
  maxRows: number;
}

const MAX_ROWS = 20;
const rows: SaveWriteRow[] = [];
let droppedRows = 0;
let lastSeq = 0;

/**
 * Exact UTF-8 byte length without allocating an encoded copy of a
 * several-hundred-KB save on every write. Matches TextEncoder,
 * including lone surrogates encoding as U+FFFD (3 bytes).
 */
export function utf8ByteLength(value: string): number {
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x80) {
      bytes += 1;
    } else if (code < 0x800) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < value.length ? value.charCodeAt(i + 1) : 0;
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        i++;
      } else {
        bytes += 3;
      }
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

export function measureSaveRaw(raw: string | null): {
  bytes: number;
  chars: number;
} {
  if (raw === null) return { bytes: 0, chars: 0 };
  return { bytes: utf8ByteLength(raw), chars: raw.length };
}

export interface SaveKeyInspection {
  readBack: SaveReadBack;
  afterBytes: number | null;
  afterChars: number | null;
  readBackMs: number;
}

/**
 * Diagnostic read-back of SAVE_KEY against the exact string that was
 * meant to land (null = meant to be absent). Never throws and never
 * feeds a caller decision; mismatch only names a silent drop.
 */
export function inspectSaveKey(expected: string | null): SaveKeyInspection {
  const start = performance.now();
  try {
    const actual = localStorage.getItem(SAVE_KEY);
    const measured = measureSaveRaw(actual);
    return {
      readBack: actual === expected ? 'match' : 'mismatch',
      afterBytes: measured.bytes,
      afterChars: measured.chars,
      readBackMs: performance.now() - start,
    };
  } catch {
    return {
      readBack: 'error',
      afterBytes: null,
      afterChars: null,
      readBackMs: performance.now() - start,
    };
  }
}

export function getSaveWriteDiagnosticsMeta(): SaveWriteDiagnosticsMeta {
  return {
    droppedRows,
    lastSeq,
    retainedRows: rows.length,
    maxRows: MAX_ROWS,
  };
}

export function recordSaveWrite(
  row: Omit<SaveWriteRow, 'seq' | 'atMs'>
): void {
  try {
    lastSeq += 1;
    rows.push({ ...row, seq: lastSeq, atMs: Date.now() });
    while (rows.length > MAX_ROWS) {
      rows.shift();
      droppedRows += 1;
    }
    const w = globalThis as unknown as {
      __noorSaveWrites?: SaveWriteRow[];
      __noorSaveWriteMeta?: SaveWriteDiagnosticsMeta;
    };
    w.__noorSaveWrites = rows;
    w.__noorSaveWriteMeta = getSaveWriteDiagnosticsMeta();
  } catch {
    // Diagnostics never break a save.
  }
}

export function getSaveWriteDiagnostics(): SaveWriteRow[] {
  return [...rows];
}

// V3.2727: top-level field delta diagnostics. Single-pass span scan
// of the raw JSON (no parse, no values retained): per top-level key
// only span length + FNV hash are kept in memory, so the next save
// can name which fields changed and by how many chars. Diagnostic
// only; never feeds a save decision.
export interface SaveFieldSpan { chars: number; hash: number }
let prevFieldSpans: Map<string, SaveFieldSpan> | null = null;

export function topLevelFieldSpans(raw: string): Map<string, SaveFieldSpan> | null {
  try {
    const spans = new Map<string, SaveFieldSpan>();
    let i = 0; const n = raw.length;
    const skipWs = () => { while (i < n && raw.charCodeAt(i) <= 32) i++; };
    skipWs();
    if (raw[i] !== '{') return null;
    i++; skipWs();
    if (raw[i] === '}') return spans;
    while (i < n) {
      skipWs();
      if (raw[i] !== '"') return null;
      const keyStart = i;
      i++;
      while (i < n && raw[i] !== '"') { if (raw[i] === '\\') i++; i++; }
      if (i >= n) return null;
      const key = JSON.parse(raw.slice(keyStart, i + 1)) as string;
      i++; skipWs();
      if (raw[i] !== ':') return null;
      i++; skipWs();
      const valStart = i;
      let depth = 0; let inStr = false;
      while (i < n) {
        const c = raw[i];
        if (inStr) {
          if (c === '\\') i++;
          else if (c === '"') inStr = false;
        } else if (c === '"') inStr = true;
        else if (c === '{' || c === '[') depth++;
        else if (c === '}' || c === ']') { if (depth === 0) break; depth--; }
        else if (c === ',' && depth === 0) break;
        i++;
      }
      let hash = 0x811c9dc5;
      for (let j = valStart; j < i; j++) {
        hash ^= raw.charCodeAt(j);
        hash = Math.imul(hash, 0x01000193);
      }
      spans.set(key, { chars: i - valStart, hash: hash >>> 0 });
      skipWs();
      if (raw[i] === ',') { i++; continue; }
      if (raw[i] === '}') return spans;
      return null;
    }
    return null;
  } catch { return null; }
}

export interface SaveDeltaDiagnostic {
  changedTopLevelFields: string[] | 'unavailable';
  topFieldDeltas: { field: string; deltaChars: number }[];
  deltaMs: number;
}

/** Compare a just-written raw save against the previous one seen. */
export function diagnoseSaveDelta(raw: string, commit: boolean): SaveDeltaDiagnostic {
  const start = performance.now();
  const next = topLevelFieldSpans(raw);
  const prev = prevFieldSpans;
  if (commit && next) prevFieldSpans = next;
  if (!next || !prev) {
    return { changedTopLevelFields: 'unavailable', topFieldDeltas: [], deltaMs: performance.now() - start };
  }
  const changed: string[] = [];
  const deltas: { field: string; deltaChars: number }[] = [];
  for (const [field, span] of next) {
    const before = prev.get(field);
    if (!before) { changed.push(field); deltas.push({ field, deltaChars: span.chars }); }
    else if (before.hash !== span.hash || before.chars !== span.chars) {
      changed.push(field);
      if (span.chars !== before.chars) deltas.push({ field, deltaChars: span.chars - before.chars });
    }
  }
  for (const [field, span] of prev) {
    if (!next.has(field)) { changed.push(field); deltas.push({ field, deltaChars: -span.chars }); }
  }
  deltas.sort((a, b) => Math.abs(b.deltaChars) - Math.abs(a.deltaChars));
  return {
    changedTopLevelFields: changed,
    topFieldDeltas: deltas.slice(0, 5),
    deltaMs: performance.now() - start,
  };
}
