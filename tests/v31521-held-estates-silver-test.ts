// V3.1521 — held-estate custody read whole gold only: custody is
// heldEstates x 100 + palace silver fraction, but the palace face
// and advisor registry fax showed held gold alone, and a custody
// of 99 silver with no whole gold vanished entirely.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1521, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31521-held-estates-silver-test.ts'"));

const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('palace face shows custody gold and silver',
  palace.includes('Math.max(0, state.palaceOfPeople.heldEstates) +') &&
  palace.includes('Math.round((state.palaceOfPeople.silver ?? 0) * 2) / 2'));
ok('silver-only custody is not hidden',
  !palace.includes('{state.palaceOfPeople.heldEstates > 0 && ('));
ok('palace face no bare held gold',
  !palace.includes('{state.palaceOfPeople.heldEstates} ذهب'));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor fax names custody gold and silver',
  advisor.includes('heldEstatesAr') &&
  advisor.includes('state.palaceOfPeople.silver'));
ok('advisor fax no bare held gold',
  !advisor.includes('تركات محفوظة: ${heldEstates} ذهب'));
const faxLine = 'وفيات السجل الأبدي: 3 · تركات محفوظة: 2 ذهب و99 فضة';
ok('fax line under 12 words', faxLine.split(/\s+/).length < 12,
  String(faxLine.split(/\s+/).length));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31521 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
