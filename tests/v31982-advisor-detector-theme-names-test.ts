// V3.1982 — the advisor observatory («حال المملكة اليوم») printed
// the Mizan profession-unemployment detector raw, with English
// theme keys («طابور «bakery» 6 باحثين، مقاعد «farm» شاغرة.»),
// while the Bourse face translates the same detector text at
// render via translateQuotedThemeIds. Now observatorySnapshot
// translates active detector lines at read, so every face reads
// Arabic theme names; the stored snapshot ring stays raw.
// Display only; no detector threshold or frozen-economy number
// moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { observatorySnapshot } from '../src/game/integrationAudit';
import { STRINGS } from '../src/game/strings';
import type { MizanMonthSnapshot } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1982, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31982-advisor-detector-theme-names-test.ts'"));

const snap = (month: number): MizanMonthSnapshot => ({
  totalMonths: month,
  basketIndex: 100,
  foodBasketIndex: 100,
  assetIndex: 100,
  silverRatioPct: null,
  arrearsSilver: 0,
  entities: [],
  waitingByTheme: { bakery: 6 },
  vacantThemes: ['farm'],
});
const state: any = createFreshGameState(7);
state.mizanSnapshots = [snap(3), snap(4)];
const view = observatorySnapshot(state);
const line = view.activeDetectorsAr.find((l) => l.includes('بطالة')) ?? '';
ok('unemployment detector line present', line.length > 0,
  view.activeDetectorsAr.join(' | '));
ok('bakery named in Arabic',
  line.includes(`«${STRINGS.themes.bakery.name}»`), line);
ok('farm named in Arabic',
  line.includes(`«${STRINGS.themes.farm.name}»`), line);
ok('no raw English theme key',
  !line.includes('«bakery»') && !line.includes('«farm»'), line);
ok('queue count still named', line.includes('6 باحثين'), line);
ok('each line under 12 words',
  view.activeDetectorsAr.every((l) => l.split('\n').every((x) =>
    x.split(/\s+/).filter(Boolean).length < 12)),
  view.activeDetectorsAr.join(' | '));
ok('stored ring untouched',
  state.mizanSnapshots[1].waitingByTheme.bakery === 6
  && state.mizanSnapshots[1].vacantThemes[0] === 'farm');

const src = readFileSync('src/game/integrationAudit.ts', 'utf8');
ok('source translates detector lines at read',
  src.includes('.map((d) => translateQuotedThemeIds(d.detailAr))'));
ok('no raw detailAr map left',
  !src.includes('.map((d) => d.detailAr)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31982 OK ${pass}/${pass}` : `v31982 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
