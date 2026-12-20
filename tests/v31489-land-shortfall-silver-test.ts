// V3.1489 — land shortfall faces showed bare decimal gold:
// quarter-price forest/sea land can leave an 11.25-gold shortfall,
// and the land card printed «ناقصهم 11.25 ذهب» while the land view
// itself names the same shortfall «11 ذهب و25 فضة». The land card
// and the «شراء وبناء» offer line now use the silver denomination;
// no price/logic change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { landBuildOfferShortfallLineAr } from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1489, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31489-land-shortfall-silver-test.ts'"));

// Offer line: fractional shortfall named in gold+silver, not decimal.
const frac = landBuildOfferShortfallLineAr(11.25);
ok('offer shortfall names gold and silver',
  frac === 'ناقصك 11 ذهب و25 فضة عشان تشتري وتبني هنا', frac ?? 'none');
const silverOnly = landBuildOfferShortfallLineAr(0.01);
ok('offer shortfall one silver named as silver',
  silverOnly === 'ناقصك 1 فضة عشان تشتري وتبني هنا', silverOnly ?? 'none');
const whole = landBuildOfferShortfallLineAr(3);
ok('offer shortfall whole gold unchanged',
  whole === 'ناقصك 3 ذهب عشان تشتري وتبني هنا', whole ?? 'none');
ok('offer shortfall silent when affordable',
  landBuildOfferShortfallLineAr(0) === null);
ok('offer lines under 12 words',
  [frac, silverOnly, whole].every((l) => !!l && words(l) < 12));

// Land card face must format the same shortfall, not print raw gold.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('land card shortfall uses silver denomination',
  inspector.includes('ناقصهم {formatGoldAmountAr(landFunding.shortfall)} عشان تشتري الأرض دي'));
ok('land card line under 12 words',
  words('ناقصهم 11 ذهب و25 فضة عشان تشتري الأرض دي') < 12);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
