// V3.1625 — material card treasury rounded to whole silver:
// callers pass exact gold+treasurySilver/100, so 99.5 silver
// became 100 and the card said «تكفي» / enabled buy-all while
// the treasury was half a silver short. NaN also hid the line.
// Treasury now floors to the half-silver step, never inventing.
import { readFileSync } from 'node:fs';
import {
  materialBuyAllBlockLineAr,
  materialRequirementsView,
} from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1625, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31625-material-treasury-half-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const prices = { ...fresh.prices, wood: 60.5, stone: 60.5 };
const viewAt = (gold: number) => materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold, prices, cubes: fresh.cubes,
});
const total = viewAt(0).totalBuySilver;
ok('missing materials cost silver', total > 0, String(total));

// Half a silver short: exact treasury is total-0.5 silver.
const short = viewAt((total - 0.5) / 100);
ok('treasury keeps half silver', short.treasurySilver === total - 0.5,
  String(short.treasurySilver));
ok('half-short cannot afford buy-all', short.canAffordBuyAll === false);
ok('treasury line names half and shortage',
  short.linesAr.includes(
    `خزينتك ${formatSilverAr(total - 0.5)} — ما تكفيش.`),
  short.linesAr.join(' | '));
ok('block line names exact half shortfall',
  materialBuyAllBlockLineAr(short)
    === `ناقصك ${formatSilverAr(0.5)} عشان تشتري الناقص كله`,
  String(materialBuyAllBlockLineAr(short)));

// Exactly enough still affords.
const exact = viewAt(total / 100);
ok('exact treasury affords', exact.treasurySilver === total
  && exact.canAffordBuyAll === true, String(exact.treasurySilver));

// Forged sub-half fraction never rounds up into coverage.
const forged = viewAt((total - 0.25) / 100);
ok('forged quarter silver invents nothing',
  forged.treasurySilver === total - 0.5 && !forged.canAffordBuyAll,
  String(forged.treasurySilver));

// NaN / negative read as zero, line stays honest.
for (const bad of [NaN, -5]) {
  const v = viewAt(bad);
  ok(`bad gold ${bad} reads zero treasury`,
    v.treasurySilver === 0 && !v.canAffordBuyAll,
    String(v.treasurySilver));
  ok(`bad gold ${bad} line honest`,
    v.linesAr.includes('خزينتك 0 فضة — ما تكفيش.'),
    v.linesAr.join(' | '));
}

ok('every line under 12 words',
  short.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  short.linesAr.join(' | '));

// 60-tick simulation stays sound.
let s = fresh;
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
