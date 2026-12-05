// Noor Al-Shaab — QW4 Golden Save (مخزن الحفظ الذهبي) verification harness
// Run: bun tests/golden-save-test.ts
//
// QW4 contract (board quick-win lane; Scribe's book م-3):
// - ONE golden slot, separate from the rolling autosave, which NEVER
//   overwrites it; starting a new game leaves it in place too.
// - The king pins the current state manually (sticky: the automatic
//   snapshot never replaces a manual pin).
// - An automatic snapshot is taken at each game-month boundary,
//   replacing only a previous AUTO snapshot and only at a later month
//   — never mid-month.
// - Restore returns the kingdom EXACTLY to the snapshot (round-trip
//   fidelity proven below by canonical comparison), carries the main
//   save's integrity standard (double stamp), and shows honest
//   metadata (game day + real timestamp).
import { readFileSync } from 'node:fs';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  clearSavedGame,
  loadPersistedSaveWithStatus,
  saveGameToStorage,
  serializeGameState,
} from '../repo/src/game/save';
import {
  maybeAutoGoldenSave,
  pinGoldenSave,
  readGoldenSave,
  readGoldenSaveMeta,
  restoreGoldenSave,
} from '../repo/src/game/goldenSave';
import {
  canonicalizeSaveValue,
  stampSaveIntegrity,
  verifySaveIntegrity,
} from '../repo/src/game/saveIntegrity';
import { GOLDEN_SAVE_KEY, SAVE_KEY } from '../repo/src/game/constants';
import type { GameState, PersistedSaveData } from '../repo/src/game/types';

type Mutable = Record<string, unknown>;
let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const store = new Map<string, string>();
(globalThis as Mutable).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};
function resetStore() {
  store.clear();
}
function ticks(s: GameState, n: number): GameState {
  let cur = s;
  for (let i = 0; i < n; i++) cur = gameReducer(cur, { type: 'TICK' });
  return cur;
}
/**
 * Canonical form of a save's STATE contents: excludes lastSavedAt (the
 * one field restore legitimately moves) and the integrity stamp (a
 * pure function of the contents, recomputed over the moved field).
 */
function canonicalSansLastSavedAt(save: PersistedSaveData): string {
  const copy = JSON.parse(JSON.stringify(save)) as Mutable;
  delete copy.lastSavedAt;
  delete copy.integrity;
  return canonicalizeSaveValue(copy);
}

// ---------- 1. Genesis anchor + manual pin basics ----------
{
  resetStore();
  const s = createFreshGameState(1_000, 1_000);
  check('anchor: fresh satisfaction = 85', s.satisfaction === 85, `got ${s.satisfaction}`);

  saveGameToStorage(s);
  const rollingBefore = store.get(SAVE_KEY);
  const meta = pinGoldenSave(s, 5_000);
  check('pin: meta kind = manual', meta.kind === 'manual');
  check('pin: meta day/months match state', meta.gameDay === s.day && meta.totalMonths === s.totalMonths);
  check('pin: meta savedAt is the real timestamp given', meta.savedAt === 5_000);
  check('pin: rolling save bytes untouched by pinning', store.get(SAVE_KEY) === rollingBefore);

  const read = readGoldenSave();
  check('pin: record reads back ok', read.status === 'ok');
  if (read.status === 'ok') {
    check(
      'pin: inner payload carries a valid main-save stamp',
      verifySaveIntegrity(read.record.save) === 'ok'
    );
    check(
      'pin: inner payload is the pinned state',
      canonicalSansLastSavedAt(read.record.save) ===
        canonicalSansLastSavedAt(serializeGameState(s, 5_000))
    );
  }
  const metaRead = readGoldenSaveMeta();
  check('pin: meta reader agrees', metaRead !== null && metaRead.savedAt === 5_000);
}

// ---------- 2. The rolling save NEVER overwrites the golden slot ----------
{
  resetStore();
  let s = createFreshGameState(2_000, 2_000);
  pinGoldenSave(s, 2_000);
  const goldenBytes = store.get(GOLDEN_SAVE_KEY);

  s = ticks(s, 600);
  saveGameToStorage(s);
  check('rolling: autosave advanced the rolling key', (store.get(SAVE_KEY) ?? '').length > 0);
  check('rolling: golden bytes identical after autosave', store.get(GOLDEN_SAVE_KEY) === goldenBytes);

  clearSavedGame();
  check('rolling: new-game clear removes the rolling save', store.get(SAVE_KEY) === undefined);
  check(
    'rolling: new-game clear deliberately leaves the golden slot',
    store.get(GOLDEN_SAVE_KEY) === goldenBytes
  );
}

// ---------- 3. Automatic snapshot rules (function level) ----------
{
  resetStore();
  const s0 = createFreshGameState(3_000, 3_000);
  check('auto: first fill written', maybeAutoGoldenSave(s0, 3_000) === 'written');
  const bytesM0 = store.get(GOLDEN_SAVE_KEY);
  check(
    'auto: same month again = already-current, bytes unchanged',
    maybeAutoGoldenSave(s0, 3_500) === 'already-current' &&
      store.get(GOLDEN_SAVE_KEY) === bytesM0
  );

  // A state in a later month (fabricated via its own save format,
  // restamped — the same coherence the loader demands).
  const laterSave = serializeGameState(s0, 3_000);
  laterSave.day = 31;
  laterSave.totalMonths = 1;
  stampSaveIntegrity(laterSave);
  const s1 = hydrateGameState(laterSave);
  check('auto: fabricated month-1 state hydrates', s1.totalMonths === 1 && s1.day === 31);
  check('auto: later month replaces auto', maybeAutoGoldenSave(s1, 4_000) === 'written');
  const meta = readGoldenSaveMeta();
  check('auto: record now month 1 / auto', meta !== null && meta.totalMonths === 1 && meta.kind === 'auto');
}

// ---------- 4. A manual pin is sticky against the auto snapshot ----------
{
  resetStore();
  const s = createFreshGameState(4_500, 4_500);
  pinGoldenSave(s, 4_500);
  const pinBytes = store.get(GOLDEN_SAVE_KEY);

  const laterSave = serializeGameState(s, 4_500);
  laterSave.day = 151;
  laterSave.totalMonths = 5;
  stampSaveIntegrity(laterSave);
  const s5 = hydrateGameState(laterSave);
  check(
    'sticky: auto at a later month keeps the manual pin',
    maybeAutoGoldenSave(s5, 9_000) === 'kept-manual' &&
      store.get(GOLDEN_SAVE_KEY) === pinBytes
  );
  const meta = readGoldenSaveMeta();
  check('sticky: record still the manual pin', meta !== null && meta.kind === 'manual' && meta.totalMonths === 0);
}

// ---------- 5. The REAL month boundary (reducer) drives the snapshot ----------
// The App driver, replicated exactly: maybeAutoGoldenSave runs on mount
// and whenever totalMonths changes. Here the boundary is crossed by
// real TICKs through the monthly heartbeat (day 30 -> 31).
{
  resetStore();
  const base = createFreshGameState(6_000, 6_000);
  const edgeSave = serializeGameState(base, 6_000);
  edgeSave.day = 30;
  edgeSave.clock = { secondsOfDay: 86_376, totalGameSeconds: 29 * 86_400 + 86_376 };
  stampSaveIntegrity(edgeSave);
  let s = hydrateGameState(edgeSave);
  check('boundary: pre-boundary state is day 30 / month 0', s.day === 30 && s.totalMonths === 0);

  // Mount: first fill at the observed month.
  maybeAutoGoldenSave(s, 6_000);
  const mountBytes = store.get(GOLDEN_SAVE_KEY);

  s = ticks(s, 3);
  check('boundary: ticks crossed into day 31 / month 1', s.day === 31 && s.totalMonths === 1, `day=${s.day} months=${s.totalMonths}`);
  check('boundary: mid-month ticks alone wrote nothing', store.get(GOLDEN_SAVE_KEY) === mountBytes);

  // The effect fires on the totalMonths change with the post-rollover state.
  check('boundary: snapshot taken at the boundary', maybeAutoGoldenSave(s, 6_100) === 'written');
  const meta = readGoldenSaveMeta();
  check(
    'boundary: snapshot is the post-rollover state (day 31, month 1)',
    meta !== null && meta.gameDay === 31 && meta.totalMonths === 1 && meta.kind === 'auto'
  );
}

// ---------- 6. Round-trip fidelity: save -> mutate -> restore -> identical ----------
{
  resetStore();
  let s = createFreshGameState(7_000, 7_000);
  s = ticks(s, 900); // a lived-in kingdom, not genesis
  pinGoldenSave(s, 7_000);
  const pinned = readGoldenSave();
  if (pinned.status !== 'ok') throw new Error('pin failed in fidelity test');
  const pinnedCanonical = canonicalSansLastSavedAt(pinned.record.save);
  const pinnedGold = s.gold;
  const pinnedDay = s.day;
  const pinnedCitizens = s.citizens.length;
  const pinnedSatisfaction = s.satisfaction;

  // Mutate hard: more time, and the state visibly diverges.
  s = ticks(s, 2_400);
  check('fidelity: mutation actually diverged (day moved)', s.day > pinnedDay, `day ${pinnedDay} -> ${s.day}`);
  saveGameToStorage(s);

  const res = restoreGoldenSave(9_500);
  check('fidelity: restore reports restored', res.status === 'restored');
  if (res.status === 'restored') {
    check('fidelity: restore moved lastSavedAt to the restore moment', res.save.lastSavedAt === 9_500);
    check(
      'fidelity: restored payload is canonically the pinned payload',
      canonicalSansLastSavedAt(res.save) === pinnedCanonical
    );
    // The rolling key now holds the restored save and the normal load
    // path accepts it unstamped-tamper-free.
    const loaded = loadPersistedSaveWithStatus();
    check('fidelity: rolling load accepts the restored save', loaded.save !== null && !loaded.tampered);
    const restored = hydrateGameState(res.save);
    check('fidelity: gold identical', restored.gold === pinnedGold, `${restored.gold} vs ${pinnedGold}`);
    check('fidelity: day identical', restored.day === pinnedDay);
    check('fidelity: citizens identical', restored.citizens.length === pinnedCitizens);
    check('fidelity: satisfaction identical', restored.satisfaction === pinnedSatisfaction);
    // Restoring does not consume the net: a second restore works too.
    const again = restoreGoldenSave(9_600);
    check('fidelity: golden slot survives restoring (second restore ok)', again.status === 'restored');
  }
}

// ---------- 7. Tamper matrix: nothing edited is ever applied ----------
{
  resetStore();
  const s = createFreshGameState(8_000, 8_000);
  pinGoldenSave(s, 8_000);
  saveGameToStorage(s);
  const rollingBytes = store.get(SAVE_KEY);
  const goldenRaw = store.get(GOLDEN_SAVE_KEY) ?? '';

  // (a) Edit the payload gold, no restamp.
  const a = JSON.parse(goldenRaw) as Mutable;
  (a.save as Mutable).gold = 5_000_000;
  store.set(GOLDEN_SAVE_KEY, JSON.stringify(a));
  check('tamper(a): payload edit detected', readGoldenSave().status === 'tampered');
  check('tamper(a): restore refused', restoreGoldenSave(8_100).status === 'tampered');
  check('tamper(a): rolling save untouched by refused restore', store.get(SAVE_KEY) === rollingBytes);

  // (b) Edit only the metadata label (savedAt).
  const b = JSON.parse(goldenRaw) as Mutable;
  b.savedAt = 1;
  store.set(GOLDEN_SAVE_KEY, JSON.stringify(b));
  check('tamper(b): metadata edit detected', readGoldenSave().status === 'tampered');

  // (c) Edit the payload AND restamp the inner save with the shipped
  // inner key — the record's own (separately keyed) stamp still catches it.
  const c = JSON.parse(goldenRaw) as Mutable;
  (c.save as Mutable).gold = 5_000_000;
  stampSaveIntegrity(c.save as PersistedSaveData);
  store.set(GOLDEN_SAVE_KEY, JSON.stringify(c));
  check('tamper(c): inner-restamped edit caught by the record stamp', readGoldenSave().status === 'tampered');

  // (d) Garbage in the slot.
  store.set(GOLDEN_SAVE_KEY, '{not json');
  check('tamper(d): garbage record refused', readGoldenSave().status === 'tampered');
  check('tamper(d): meta reader hides a tampered slot', readGoldenSaveMeta() === null);

  // (e) Missing slot.
  resetStore();
  check('missing: read reports missing', readGoldenSave().status === 'missing');
  check('missing: restore reports missing', restoreGoldenSave(8_200).status === 'missing');
}

// ---------- 8. Wiring fences (the B13 pattern): UI + driver + isolation ----------
{
  const app = readFileSync(new URL('../repo/src/App.tsx', import.meta.url), 'utf8');
  check('wiring: App drives the auto snapshot', app.includes('maybeAutoGoldenSave(state, Date.now())'));
  check('wiring: App dispatches APPLY_GOLDEN_SAVE on restore', app.includes("type: 'APPLY_GOLDEN_SAVE'"));
  check('wiring: App passes golden props to SettingsModal', app.includes('goldenMeta={goldenMeta}') && app.includes('onRestoreGolden={handleRestoreGolden}'));
  const modals = readFileSync(new URL('../repo/src/components/Modals.tsx', import.meta.url), 'utf8');
  check('wiring: SettingsModal renders the golden section', modals.includes('goldenTitle') && modals.includes('goldenRestoreConfirmPrompt'));
  const saveSrc = readFileSync(new URL('../repo/src/game/save.ts', import.meta.url), 'utf8');
  check('isolation: the rolling save module never references the golden key', !saveSrc.includes('GOLDEN_SAVE_KEY'));
  const goldenSrc = readFileSync(new URL('../repo/src/game/goldenSave.ts', import.meta.url), 'utf8');
  check('isolation: golden module is the golden key\u2019s only writer', goldenSrc.includes('GOLDEN_SAVE_KEY'));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
