// V3.1845 — material chips printed have/needed as a bare ratio
// («الطوب 2/3») and aria named only the needed side; name both
// sides in units via existing unitsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { unitsCountAr, unitsObjectCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1845, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31845-material-chip-units-test.ts'"));

const cases: Array<[number, number, string]> = [
  [0, 1, '0 وحدة من 1 وحدة'],
  [2, 3, '2 وحدتان من 3 وحدات'],
  [3, 11, '3 وحدات من 11 وحدة'],
];
for (const [have, needed, want] of cases) {
  const got = `${unitsCountAr(have)} من ${unitsObjectCountAr(needed)}`;
  ok(`chip ${have}/${needed}`, got === want, got);
  ok(`chip ${have}/${needed} under 12 words`, words(got) < 12, got);
}

const src = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('level1 aria names both sides',
  src.includes('aria-label={`${STRINGS.resources[res]} ${unitsCountAr(warehouse[res] ?? 0)} من ${unitsObjectCountAr(needed)} — اختر طريقة الحصول`}'));
ok('level2 aria names both sides',
  src.includes('aria-label={`${STRINGS.resources[res]} ${unitsCountAr(have)} من ${unitsObjectCountAr(needed)} — اختر طريقة الحصول`}'));
ok('level1 visible chip names units',
  src.includes('{unitsCountAr(warehouse[res] ?? 0)} من {unitsObjectCountAr(needed)}'));
ok('level2 visible chip names units',
  src.includes('{unitsCountAr(have)} من {unitsObjectCountAr(needed)}'));
ok('no bare visible ratio level1', !src.includes('{warehouse[res] ?? 0}/{needed}'));
ok('no bare visible ratio level2', !src.includes('{have}/{needed}'));
ok('no bare aria ratio', !src.includes('}/${unitsCountAr(needed)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
