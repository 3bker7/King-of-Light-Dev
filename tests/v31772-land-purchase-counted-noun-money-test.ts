// V3.1772 — land-purchase success faces printed a fixed
// counted-noun form and raw decimal gold for every count:
// buying two plots answered «تم شراء 2 أراضٍ بمبلغ 52.5 ذهب»
// (bulk and multi alike), while 2 takes the oblique dual
// «أرضين», 11-20 «أرضًا», and money names gold/silver exact
// («52 ذهب و50 فضة»), never a raw decimal. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import * as countNoun from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linesUnder12 = (s: string) =>
  s.split('\n').every((l) => words(l) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1772, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31772-land-purchase-counted-noun-money-test.ts'"));

const landsObjectCountAr = (countNoun as any).landsObjectCountAr;
const bands = [
  [1, '1 أرض'], [2, '2 أرضين'], [3, '3 أراضٍ'],
  [11, '11 أرضًا'], [20, '20 أرضًا'], [103, '103 أراضٍ'],
] as const;
for (const [n, face] of bands) {
  ok(`landsObjectCountAr ${n}`,
    typeof landsObjectCountAr === 'function' &&
    landsObjectCountAr(n) === face,
    typeof landsObjectCountAr === 'function'
      ? landsObjectCountAr(n) : 'helper missing');
}

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// Two chained plots (95 then 106) cost 52.5 gold in this seed:
// the face must name the dual and exact gold+silver.
for (const type of ['BUY_CUBES_BULK', 'BUY_CUBES_MULTI'] as const) {
  const out: any = gameReducer(
    { ...fresh, toasts: [], gold: 1000000 },
    { type, cubeIds: [95, 106], now: T } as any);
  const msg = out.toasts.map((t: any) => t.message)
    .find((m: string) => m.includes('تم شراء')) ?? '';
  ok(`${type} two plots counted noun`,
    msg.includes('تم شراء 2 أرضين'), msg);
  ok(`${type} two plots exact money`,
    msg.includes('بمبلغ 52 ذهب و50 فضة') &&
    !/\d+\.\d+\s*ذهب/.test(msg) && linesUnder12(msg), msg);
}

// Land+build success names exact money too.
const landBuild = STRINGS.toasts.landAndBuildPurchased('مزرعة', 52.5);
ok('landAndBuildPurchased exact money',
  landBuild.includes('بمبلغ 52 ذهب و50 فضة') &&
  !/\d+\.\d+\s*ذهب/.test(landBuild) && linesUnder12(landBuild),
  landBuild);

// Multi-buy cap face stays correct through the same helper.
const cap: any = gameReducer(
  { ...fresh, toasts: [] },
  { type: 'BUY_CUBES_MULTI',
    cubeIds: Array.from({ length: 21 }, (_, i) => i), now: T } as any);
const capMsg = cap.toasts.map((t: any) => t.message).join('\n');
ok('multi-buy cap counted noun',
  capMsg.includes('20 أرضًا') && linesUnder12(capMsg), capMsg);

// Source scan: no fixed counted form or raw-gold purchase face left.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
const production = readFileSync('src/game/production.ts', 'utf8');
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('no fixed land form left in gameState',
  !/\$\{[^}]+\} أراضٍ/.test(gameState) &&
  !/\$\{[^}]+\} أرضاً/.test(gameState));
ok('no fixed land form left in production',
  !/\$\{[^}]+\} أرضاً/.test(production));
ok('no raw total gold left in landAndBuildPurchased',
  !/بمبلغ \$\{total\} ذهب/.test(strings));

// 60-tick simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
ok('60-tick simulation sound', sim.population > 0, `pop=${sim.population}`);

console.log(`v31772: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
