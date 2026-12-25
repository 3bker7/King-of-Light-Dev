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
