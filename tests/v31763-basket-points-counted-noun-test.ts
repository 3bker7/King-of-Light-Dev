// V3.1763 — living-basket faces printed a fixed counted noun
// for every index («سلة المعيشة 103 نقطة», «متوسط 3 شهور
// 103 نقطة»); compound counts follow their last two digits
// (103 نقاط, 111 نقطة, 100 نقطة). Now via
// pointsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { BASE_BUY_PRICES } from '../src/game/constants';
import {
  evolveWageIndex, sanitizeWageIndexState,
} from '../src/game/wageIndex';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1763, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31763-basket-points-counted-noun-test.ts'"));

const scaledPrices = (f: number) => Object.fromEntries(
  Object.entries(BASE_BUY_PRICES).map(([k, v]) => [k, (v as number) * f]),
) as any;

// Wage-index reason lines, behaviorally, per basket index.
for (const [f, want] of [
  [1.0, 'سلة المعيشة 100 نقطة'],
  [1.02, 'سلة المعيشة 102 نقطة'],
  [1.03, 'سلة المعيشة 103 نقاط'],
  [1.11, 'سلة المعيشة 111 نقطة'],
] as Array<[number, string]>) {
  const r = evolveWageIndex(undefined, 1, scaledPrices(f), 1);
  ok(`wage basket wording ${want}`,
    r.state.reasonAr.includes(want), r.state.reasonAr);
  ok(`wage basket lines under 12 words ${want}`,
    r.state.reasonAr.split('\n').every((l) => words(l) < 12),
    r.state.reasonAr);
}
// Smoothed-average line carries the same counted noun.
const avg = evolveWageIndex(undefined, 1, scaledPrices(1.03), 1);
ok('wage average wording 103 نقاط',
  avg.state.reasonAr.includes('متوسط 3 شهور 103 نقاط'), avg.state.reasonAr);

// Old-save rebuild: bare basket number gains the counted unit.
const rebuilt = sanitizeWageIndexState({
  basketHistory: [103], lastBasket: 103, targetFloorGold: 12,
  lastAdjustmentMonth: 0,
  reasonAr: 'سلة المعيشة 103\nالحد الأدنى 5 ذهب',
});
ok('old-save basket wording 103 نقاط',
  rebuilt.reasonAr.includes('سلة المعيشة 103 نقاط'), rebuilt.reasonAr);
const rebuiltWrong = sanitizeWageIndexState({
  basketHistory: [103], lastBasket: 103, targetFloorGold: 12,
  lastAdjustmentMonth: 0,
  reasonAr: 'سلة المعيشة 103 نقطة\nالحد الأدنى 5 ذهب',
});
ok('old-save wrong unit corrected 103 نقاط',
  rebuiltWrong.reasonAr.includes('سلة المعيشة 103 نقاط') &&
  !rebuiltWrong.reasonAr.includes('103 نقطة'), rebuiltWrong.reasonAr);

// Mizan basket band lines, behaviorally.
const snap = (basketIndex: number) => ([{
  totalMonths: 10, basketIndex, foodBasketIndex: 100, assetIndex: 100,
  silverRatioPct: null, arrearsSilver: 0, entities: [],
  waitingByTheme: {}, vacantThemes: [], treasuryCoverMonths: 3,
}] as any);
const above = runMizanDetectors(snap(203))
  .find((d) => d.id === 'inflation');
ok('mizan above wording 203 نقاط',
  !!above && above.detailAr.includes('سلة المعيشة 203 نقاط'),
  above?.detailAr);
const below = runMizanDetectors(snap(3))
  .find((d) => d.id === 'deflation');
ok('mizan below wording 3 نقاط',
  !!below && below.detailAr.includes('سلة المعيشة 3 نقاط'),
  below?.detailAr);

// Source scan: no fixed basket counted noun on these faces.
for (const f of ['src/game/wageIndex.ts', 'src/game/mizanDetectors.ts']) {
  const src = readFileSync(f, 'utf8');
  const bad = src.split('\n').filter((l) =>
    /سلة المعيشة \$\{[^}]+\} نقطة/.test(l) ||
    /متوسط 3 شهور \$\{[^}]+\} نقطة/.test(l));
  ok(`${f} no fixed basket counted noun`, bad.length === 0, bad.join(' | '));
}

let t: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
