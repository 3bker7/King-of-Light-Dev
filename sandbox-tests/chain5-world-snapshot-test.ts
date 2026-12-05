// Noor Al-Shaab — Chain Step 5, E4: the world snapshot builder +
// detailAr read-time translation (CREW-LOG §0.4.5).
// Run: bun sandbox-tests/chain5-world-snapshot-test.ts
//
// Proves:
//  - translateDetailArAtRead translates raw theme ids embedded in
//    «» quotes inside stored detector text at READ time, exactly as
//    the display layer does (single implementation), and passes
//    unknown ids / unquoted text through untouched.
//  - translateDetectorReportAtRead returns a NEW report object; the
//    stored report it read is byte-identical afterwards.
//  - buildWorldSnapshot builds the model's world view from real
//    state only: month and population trace to the state it was
//    handed, the detector reports are derived at read from the
//    STORED snapshot ring with detailAr translated, and the newest
//    balance boundary rides as a detached copy.
//  - THE IMMUTABILITY GATE: stored data is never mutated by
//    snapshot building or by translation — the whole input state is
//    byte-identical (JSON) before/after, the builder survives a
//    deep-frozen input, and mutating the returned snapshot cannot
//    reach back into the stored ring.
import { createFreshGameState } from '../src/game/gameState';
import { runMizanDetectors, type MizanDetectorReport } from '../src/game/mizanDetectors';
import {
  buildWorldSnapshot,
  translateDetailArAtRead,
  translateDetectorReportAtRead,
} from '../src/game/modelWiring';
import { translateQuotedThemeIds } from '../src/game/strings';
import type { GameState, MizanMonthSnapshot } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const NOW = 1_700_000_000_000;

function balance(month: number, waiting: Record<string, number>): MizanMonthSnapshot {
  return {
    totalMonths: month,
    basketIndex: 100,
    foodBasketIndex: 100,
    assetIndex: 100,
    silverRatioPct: null,
    valueDwellMonths: null,
    treasuryCoverMonths: null,
    treasuryOutflow: null,
    treasuryIncomeGold: null,
    arrearsSilver: 0,
    entities: [
      { id: 'treasury', recorded: 100, available: 100 },
      { id: 'palace', recorded: 600, available: 100 },
      { id: 'bank', recorded: 1200, available: 200 },
    ],
    waitingByTheme: waiting,
    vacantThemes: ['cafe'],
  };
}

// ── translateDetailArAtRead ────────────────────────────────────────
{
  const raw = 'بطالة مهنية مزمنة: طابور «bakery» بطول 7 لشهرين متتاليين بينما مقاعد «cafe» شاغرة';
  const out = translateDetailArAtRead(raw);
  check('translate: «bakery» becomes «مخبز»', out.includes('«مخبز»'), out);
  check('translate: «cafe» becomes «مقهى»', out.includes('«مقهى»'), out);
  check('translate: no raw theme id survives', !out.includes('bakery') && !out.includes('cafe'), out);
  check(
    'translate: identical to the display layer helper (one implementation)',
    out === translateQuotedThemeIds(raw)
  );
  check(
    'translate: unknown id passes through untouched',
    translateDetailArAtRead('طابور «no_such_theme» قائم') === 'طابور «no_such_theme» قائم'
  );
  check(
    'translate: unquoted text is byte-identical',
    translateDetailArAtRead('نص بلا معرّفات') === 'نص بلا معرّفات'
  );
  check('translate: empty string stays empty', translateDetailArAtRead('') === '');
}

// ── translateDetectorReportAtRead: copy semantics ─────────────────
{
  const stored: MizanDetectorReport = {
    id: 'profession_unemployment',
    active: true,
    detailAr: 'طابور «bakery» بطول 7',
    numbers: { waiting: 7, vacantThemes: 1 },
  };
  const storedJson = JSON.stringify(stored);
  const copy = translateDetectorReportAtRead(stored);
  check('report: returns a NEW object', copy !== stored);
  check('report: numbers are a NEW object too', copy.numbers !== stored.numbers);
  check('report: stored report byte-identical after the read', JSON.stringify(stored) === storedJson);
  check('report: copy detailAr translated', copy.detailAr.includes('«مخبز»'), copy.detailAr);
  check(
    'report: id/active/numbers preserved',
    copy.id === stored.id && copy.active === stored.active &&
      JSON.stringify(copy.numbers) === JSON.stringify(stored.numbers)
  );
}

// ── buildWorldSnapshot: traceability + translation ────────────────
const ring: MizanMonthSnapshot[] = [balance(11, { bakery: 6 }), balance(12, { bakery: 7 })];
const base = createFreshGameState(NOW, 4242);
const state: GameState = { ...base, totalMonths: 12, mizanSnapshots: ring };
{
  const snap = buildWorldSnapshot(state);
  check('snapshot: month traces to state.totalMonths', snap.month === 12);
  check(
    'snapshot: population traces to the real citizens array',
    snap.population === state.citizens.length,
    `${snap.population} vs ${state.citizens.length}`
  );
  const raw = runMizanDetectors(ring);
  check(
    'snapshot: one report per detector, same ids/order as the raw derivation',
    snap.detectors.length === raw.length &&
      snap.detectors.every((d, i) => d.id === raw[i].id && d.active === raw[i].active)
  );
  const prof = snap.detectors.find((d) => d.id === 'profession_unemployment');
  const profRaw = raw.find((d) => d.id === 'profession_unemployment');
  check('snapshot: profession detector is active on this ring', prof?.active === true);
  check(
    'snapshot: detailAr translated at read («bakery» -> «مخبز»)',
    !!prof && prof.detailAr.includes('«مخبز»') && !prof.detailAr.includes('bakery'),
    prof?.detailAr
  );
  check(
    'snapshot: numbers identical to the raw derivation (translation touches text only)',
    !!prof && !!profRaw && JSON.stringify(prof.numbers) === JSON.stringify(profRaw.numbers)
  );
  check(
    'snapshot: latestBalance equals the newest stored boundary',
    JSON.stringify(snap.latestBalance) === JSON.stringify(ring[ring.length - 1])
  );
  check(
    'snapshot: latestBalance is a detached copy (object, entities, queues)',
    snap.latestBalance !== null &&
      snap.latestBalance !== ring[ring.length - 1] &&
      snap.latestBalance.entities !== ring[ring.length - 1].entities &&
      snap.latestBalance.waitingByTheme !== ring[ring.length - 1].waitingByTheme
  );
}

// ── THE IMMUTABILITY GATE ──────────────────────────────────────────
{
  const stateJsonBefore = JSON.stringify(state);
  const ringJsonBefore = JSON.stringify(state.mizanSnapshots);
  const snap = buildWorldSnapshot(state);
  for (const d of snap.detectors) void translateDetailArAtRead(d.detailAr);
  check(
    'immutability: whole input state byte-identical after snapshot building',
    JSON.stringify(state) === stateJsonBefore
  );
  check(
    'immutability: stored ring byte-identical after snapshot building',
    JSON.stringify(state.mizanSnapshots) === ringJsonBefore
  );
  // Mutating the returned view must not reach back into stored data.
  if (snap.latestBalance) {
    snap.latestBalance.waitingByTheme['bakery'] = 999;
    snap.latestBalance.entities[0].recorded = -1;
  }
  check(
    'immutability: mutating the snapshot cannot reach the stored ring',
    JSON.stringify(state.mizanSnapshots) === ringJsonBefore
  );
  // A stored processor-style month summary: translate its report at
  // read; the stored summary object stays byte-identical.
  const storedSummary = {
    mizan: {
      detectors: [
        {
          id: 'profession_unemployment',
          active: true,
          detailAr: 'طابور «bakery» بطول 7',
          numbers: { waiting: 7 },
        } as MizanDetectorReport,
      ],
    },
  };
  const summaryJson = JSON.stringify(storedSummary);
  const readCopy = translateDetectorReportAtRead(storedSummary.mizan.detectors[0]);
  check(
    'immutability: stored month summary byte-identical after read translation',
    JSON.stringify(storedSummary) === summaryJson && readCopy.detailAr.includes('«مخبز»')
  );
}

// ── deep-frozen input: the builder is a pure reader ───────────────
{
  const deepFreeze = (v: unknown): void => {
    if (v && typeof v === 'object') {
      for (const child of Object.values(v as Record<string, unknown>)) deepFreeze(child);
      Object.freeze(v);
    }
  };
  const frozenRing: MizanMonthSnapshot[] = [balance(11, { bakery: 6 }), balance(12, { bakery: 7 })];
  deepFreeze(frozenRing);
  let threw = false;
  let snap: ReturnType<typeof buildWorldSnapshot> | null = null;
  try {
    snap = buildWorldSnapshot({ totalMonths: 12, citizens: state.citizens, mizanSnapshots: frozenRing });
  } catch {
    threw = true;
  }
  check('frozen: builder does not throw on a deep-frozen ring', !threw);
  check(
    'frozen: snapshot from frozen input matches the unfrozen build',
    !!snap && JSON.stringify(snap) === JSON.stringify(buildWorldSnapshot(state))
  );
}

// ── degenerate inputs ──────────────────────────────────────────────
{
  const empty = buildWorldSnapshot({ totalMonths: 0, citizens: [], mizanSnapshots: [] });
  check('empty ring: latestBalance is null', empty.latestBalance === null);
  check(
    'empty ring: all six detectors present and silent (a detector with no measurement does not speak)',
    empty.detectors.length === 6 && empty.detectors.every((d) => !d.active && d.detailAr === '')
  );
  check('empty ring: population 0, month 0', empty.population === 0 && empty.month === 0);
  const single = buildWorldSnapshot({
    totalMonths: 5,
    citizens: state.citizens,
    mizanSnapshots: [balance(5, {})],
  });
  check(
    'single snapshot: parity with the raw derivation',
    JSON.stringify(single.detectors.map((d) => [d.id, d.active])) ===
      JSON.stringify(runMizanDetectors([balance(5, {})]).map((d) => [d.id, d.active]))
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
