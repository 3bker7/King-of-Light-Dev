// V3.2723: SAVE_KEY write-source diagnostics. In-memory ring only:
// no storage, no network, no save payload, no uid. Exists to explain
// save-size jumps (490228 -> 317968 observed live) by naming which
// path wrote, with before/after byte counts and honest ok flag.
export type SaveWriteSource =
  | 'autosave'
  | 'flush'
  | 'identity-swap'
  | 'absence-settle'
  | 'absence-forfeit'
  | 'profile'
  | 'golden-restore'
  | 'clear'
  | 'quarantine';

export interface SaveWriteRow {
  source: SaveWriteSource;
  beforeBytes: number;
  afterBytes: number;
  ok: boolean;
  day?: number;
  totalMonths?: number;
  population?: number;
  atMs: number;
}

const MAX_ROWS = 20;
const rows: SaveWriteRow[] = [];

export function recordSaveWrite(
  row: Omit<SaveWriteRow, 'atMs'>
): void {
  try {
    rows.push({ ...row, atMs: Date.now() });
    while (rows.length > MAX_ROWS) rows.shift();
    const w = globalThis as unknown as {
      __noorSaveWrites?: SaveWriteRow[];
    };
    w.__noorSaveWrites = rows;
  } catch {
    // Diagnostics never break a save.
  }
}

export function getSaveWriteDiagnostics(): SaveWriteRow[] {
  return [...rows];
}
