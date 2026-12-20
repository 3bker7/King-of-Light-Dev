// V3.1501 — istisna' clean record ignored silver wage arrears:
// state.arrears is whole gold and salarySystem.unpaidSilver is the
// exact 0..99 remainder, but eligibility and the bank face read gold
// only. Silver-only arrears passed as «مفيش متأخرات», and gold+silver
// hid the silver. The clean-record gate must use the exact pool.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createConstructionIstisna,
  evaluateIstisnaEligibility,
} from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1501, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31501-istisna-arrears-silver-test.ts'"));

function readyState(arrears: number, unpaidSilver: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.arrears = arrears;
  s.salarySystem = { ...s.salarySystem, unpaidSilver };
  s.constructionIstisna = {
    ...createConstructionIstisna(),
    status: 'ready',
    settledContracts: 4,
  };
  s.lastMonthStats = { ...s.lastMonthStats, foodRevenue: 100000 };
  return s;
}
const args = { cost: 100, ownFunds: 50, remaining: 50, themeId: 'farm' as const };

// Silver-only arrears are still unpaid wages: clean record must block.
const silverOnly = evaluateIstisnaEligibility(readyState(0, 99), args);
ok('silver-only arrears block istisna',
  silverOnly.maxLeg === 0 && silverOnly.block?.reason === 'arrears',
  JSON.stringify(silverOnly.block));
ok('silver-only block names 99 silver',
  !!silverOnly.block && silverOnly.block.detailAr.includes('99 فضة')
  && !silverOnly.block.detailAr.includes('0 ذهب'),
  silverOnly.block?.detailAr);
ok('silver-only block under 12 words',
  !!silverOnly.block && under12(silverOnly.block.detailAr),
  silverOnly.block?.detailAr);

// Gold plus silver names both parts, never whole gold only.
const mixed = evaluateIstisnaEligibility(readyState(45, 67), args);
ok('mixed arrears block names gold and silver',
  mixed.block?.reason === 'arrears'
  && mixed.block.detailAr.includes('45 ذهب و67 فضة'),
  mixed.block?.detailAr);
ok('mixed block under 12 words',
  !!mixed.block && under12(mixed.block.detailAr), mixed.block?.detailAr);

// A truly clean pool still passes this gate.
const clean = evaluateIstisnaEligibility(readyState(0, 0), args);
ok('clean arrears pool does not block', clean.block?.reason !== 'arrears',
  JSON.stringify(clean.block));

// Bank face must read the same exact pool, not whole gold only.
const overlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
ok('bank clean-record face reads unpaid silver',
  overlay.includes('salarySystem.unpaidSilver')
  && !overlay.includes('state.arrears <= 0 && ist.deferredDue')
  && !overlay.includes('أجور متأخرة مجمعة ${state.arrears} ذهب'));

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
