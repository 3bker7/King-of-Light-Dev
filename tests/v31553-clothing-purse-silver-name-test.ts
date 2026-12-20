// V3.1553 — a citizen's clothing purse is his whole-gold wealth
// plus his half-silver wage purse, and his outfit/shoes shortfall
// includes the 10-gold reserve (plus any wage reserve), so both
// routinely pass 100 silver. The clothing face named the raw
// silver count: 20 gold + 99.5 silver read «محفظته 2099.5 فضة»
// and a shortfall past a gold hid its gold part.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1553, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31553-clothing-purse-silver-name-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const citizen = {
  ...base.citizens[0],
  id: 1,
  birthMonth: base.totalMonths - 25,
  wealth: 20,
  wageSilver: 99.5,
  wardrobe: { outfits: [], current: -1, shoes: null },
};
const state: GameState = {
  ...base,
  citizens: [citizen] as GameState['citizens'],
  population: 1,
  privateAds: [{
    ownerId: 1, wage: 20, filledBy: 2, unpaidWage: 0,
  } as GameState['privateAds'][number]],
};
const view = citizenClothingPurchaseWearView(state, { citizenId: 1 });
const lines = view.linesAr.flatMap((l) => l.split('\n'));

ok('purse value exact', view.citizenPurseSilver === 2099.5,
  String(view.citizenPurseSilver));
ok('purse named gold and silver',
  lines.includes('محفظته 20 ذهب و99.5 فضة'), lines.join(' | '));
ok('purse not raw silver count',
  !lines.some((l) => l.includes('2099.5 فضة')), lines.join(' | '));
ok('outfit shortfall past a gold',
  (view.citizenOutfitShortfallSilver ?? 0) > 100,
  String(view.citizenOutfitShortfallSilver));
ok('outfit shortfall named gold and silver',
  lines.includes(`ناقصه ${formatSilverAr(view.citizenOutfitShortfallSilver ?? 0)}`),
  lines.join(' | '));
ok('shoes shortfall named gold and silver',
  lines.includes(`ناقصه ${formatSilverAr(view.citizenShoesShortfallSilver ?? 0)}`),
  lines.join(' | '));
ok('shortfalls not raw silver counts',
  !lines.some((l) =>
    l === `ناقصه ${view.citizenOutfitShortfallSilver} فضة` ||
    l === `ناقصه ${view.citizenShoesShortfallSilver} فضة`),
  lines.join(' | '));
ok('every line under 12 words',
  lines.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  lines.filter((l) => l.split(/\s+/).filter(Boolean).length >= 12).join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31553 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
