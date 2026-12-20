// V3.1533 — palace custody silver settles in half steps up to
// 99.5 (hydrate keeps the half), but the palace face and the
// advisor registry fax floored it at 99, hiding the last half
// silver of held-estate custody from the player.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1533, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31533-held-estates-half-silver-test.ts'"));

const fax = {
  id: 'fax-registry-1', month: 1, office: 'registry',
  textAr: 'سجل', status: 'new',
} as any;
const custodyLine = (heldEstates: number, silver: number) => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  s.palaceOfPeople = { ...s.palaceOfPeople, heldEstates, silver };
  return adviseFax(fax, s).dataAr;
};

ok('fax names 99.5 custody silver',
  custodyLine(2, 99.5).includes('2 ذهب و99.5 فضة'), custodyLine(2, 99.5));
ok('fax names half silver alone',
  custodyLine(0, 0.5).includes('تركات محفوظة: 0.5 فضة'), custodyLine(0, 0.5));
ok('fax forged silver clamped at 99.5',
  custodyLine(2, 5000).includes('2 ذهب و99.5 فضة'), custodyLine(2, 5000));
ok('fax whole silver unchanged',
  custodyLine(2, 99).includes('2 ذهب و99 فضة'), custodyLine(2, 99));
ok('fax line under 12 words',
  custodyLine(2, 99.5).split(/\s+/).length < 12, custodyLine(2, 99.5));

const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('palace face keeps custody half silver',
  palace.includes('Math.min(99.5, Math.max(0, Math.round((state.palaceOfPeople.silver ?? 0) * 2) / 2))'));
ok('palace face no floored custody silver',
  !palace.includes('Math.floor(state.palaceOfPeople.silver ?? 0)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31533 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
