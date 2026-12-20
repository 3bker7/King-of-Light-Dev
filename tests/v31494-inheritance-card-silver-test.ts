// V3.1494 — an inheritance share is exact silver (1125 silver =
// 11 gold and 25 silver) and the estate register names it so, but
// the citizen card read only the whole-gold part: the 25 silver
// vanished, and a share under one gold showed no money at all.
// The held trust had the same hole (legacy gold mirror only).
// Name gold and silver on the card; no logic/number change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  formatSilverAmountAr, getInheritanceReceivedBy,
} from '../src/game/inheritance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1494, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31494-inheritance-card-silver-test.ts'"));

const estates: any = [{
  citizenId: 900, name: 'المتوفى', deathMonth: 3, settledMonth: 3,
  goldFromWealth: 11, trustFoldedGold: 0, liquidationGold: 0,
  toPalace: 0, toPalaceSilver: 0,
  shares: [
    {
      heirId: 7, relationAr: 'ابن', weight: 2, gold: 11, silver: 1125,
      fractionNum: 1, fractionDen: 2, inTrust: false, cubeIds: [],
      outfitCount: 0,
    },
    {
      heirId: 7, relationAr: 'ابن', weight: 1, gold: 0, silver: 25,
      fractionNum: 1, fractionDen: 4, inTrust: true, cubeIds: [],
      outfitCount: 0,
    },
  ],
}];
const received = getInheritanceReceivedBy(estates, 7);
ok('both shares received', received.length === 2, String(received.length));
ok('share keeps its exact silver',
  received[0]?.silver === 1125, JSON.stringify(received[0]));
ok('share under one gold keeps its silver',
  received[1]?.silver === 25, JSON.stringify(received[1]));
ok('silver names gold and silver',
  formatSilverAmountAr(1125) === '11 ذهب و25 فضة'
  && formatSilverAmountAr(25) === '25 فضة');
ok('money lines under 12 words',
  words(`${formatSilverAmountAr(1125)} أمانة لدى القصر`) < 12
  && words(`حتى الرشد: ${formatSilverAmountAr(1125)}.`) < 12);

const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card renders received silver, not gold only',
  card.includes('formatSilverAmountAr(r.silver)')
  && !card.includes('${r.gold} ذهب'));
ok('card trust reads exact silver',
  card.includes('inheritanceTrustsSilver')
  && card.includes('formatSilverAmountAr(inheritanceView.trustSilver)'));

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
