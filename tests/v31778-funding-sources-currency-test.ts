// V3.1778 — funding-source toast printed raw decimal gold for
// fractional quarter-price costs («موّل 11.25 ذهب», «استصناع
// 52.5 ذهب») although planConstructionFunding keeps exact silver
// and every other money face names gold and silver. Name exact
// gold/silver on the valve, istisna and margin amounts.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  describeFundingSourcesAr,
  type ConstructionFundingPlan,
} from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1778, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31778-funding-sources-currency-test.ts'"));

const plan = (over: Partial<ConstructionFundingPlan>): ConstructionFundingPlan => ({
  cost: 500, fromTreasury: 100, fromValve: 0, fromIstisna: 0,
  ok: true, shortfall: 0, istisnaBlock: null, pledgeCubeId: null,
  ...over,
});

const valve = describeFundingSourcesAr(plan({ fromValve: 11.25 }), 0.1) ?? '';
ok('valve fraction named in silver', valve.includes('11 ذهب و25 فضة'), valve);
ok('valve no raw decimal gold', !valve.includes('11.25'), valve);

const valveHalf = describeFundingSourcesAr(plan({ fromValve: 0.5 }), 0.1) ?? '';
ok('valve half gold named as silver', valveHalf.includes('50 فضة'), valveHalf);
ok('valve half no raw decimal gold', !valveHalf.includes('0.5'), valveHalf);

const istisna = describeFundingSourcesAr(plan({ fromIstisna: 52.5 }), 0.1) ?? '';
ok('istisna fraction named in silver', istisna.includes('52 ذهب و50 فضة'), istisna);
ok('istisna no raw decimal gold', !istisna.includes('52.5'), istisna);
ok('istisna margin still named', istisna.includes('ربح 5 ذهب'), istisna);
ok('istisna term still named', istisna.includes('6 أشهر'), istisna);

const both = describeFundingSourcesAr(
  plan({ fromValve: 11.25, fromIstisna: 52.5 }), 0.1) ?? '';
for (const line of both.split('\n'))
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).length < 12, line);

const src = readFileSync('src/game/construction.ts', 'utf8');
ok('source no raw valve amount', !src.includes('موّل ${plan.fromValve} ذهب'));
ok('source no raw istisna amount', !src.includes('استصناع ${plan.fromIstisna} ذهب'));
ok('source no raw margin amount', !src.includes('ربح ${margin} ذهب'));

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
