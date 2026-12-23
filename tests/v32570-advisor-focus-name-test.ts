// V3.2570 — advisor focus button names the place,
// never technical row/column coordinates (owner face
// law: cubes are data only, no technical wording).
import { readFileSync } from 'node:fs';
import { advisorFocusPlaceNameAr } from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2570', num(GAME_VERSION) >= 2570, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32570-advisor-focus-name-test.ts'"));

const overlay = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
ok('no coordinates on advisor face',
  !overlay.includes('cubeTitle'));
ok('label resolved from live state',
  overlay.includes('advisorFocusPlaceNameAr(state.cubes'));

const cubes: any[] = [
  { id: 10, themeId: 'mill', secondThemeId: null },
  { id: 11, themeId: 'house', secondThemeId: 'bakery' },
  { id: 12, themeId: null, secondThemeId: null },
];
ok('building named', advisorFocusPlaceNameAr(cubes, 10) === 'طاحونة',
  advisorFocusPlaceNameAr(cubes, 10));
ok('second building named when line names it',
  advisorFocusPlaceNameAr(cubes, 11, 'المخبز واقف') === 'مخبز',
  advisorFocusPlaceNameAr(cubes, 11, 'المخبز واقف'));
ok('two buildings unnamed stays honest',
  advisorFocusPlaceNameAr(cubes, 11) === 'مكان',
  advisorFocusPlaceNameAr(cubes, 11));
const dup: any[] = [
  { id: 20, themeId: 'mill', secondThemeId: null },
  { id: 21, themeId: 'mill', secondThemeId: null },
];
ok('duplicate distinguished without coordinates',
  advisorFocusPlaceNameAr(dup, 21) === 'طاحونة (2 من 2 بنفس الاسم)',
  advisorFocusPlaceNameAr(dup, 21));
ok('empty land plain', advisorFocusPlaceNameAr(cubes, 12) === 'أرض',
  advisorFocusPlaceNameAr(cubes, 12));
ok('missing place honest',
  advisorFocusPlaceNameAr(cubes, 99) === 'مكان',
  advisorFocusPlaceNameAr(cubes, 99));
for (const id of [10, 11, 12, 99]) {
  const label = `انتقل هناك: ${advisorFocusPlaceNameAr(cubes, id)}`;
  ok(`label plain ${id}`,
    !/صف|عمود/.test(label) && label.split(' ').length < 12, label);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
