// V3.1530 — household loyalty floored arrears silver, so 0.5
// silver arrears alone never touched a working family's loyalty
// or reasons, and mixed arrears hid the half, while arrears
// silver settles in half-silver steps.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { assessHousehold, type DefectionContext } from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1530, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31530-defection-arrears-half-silver-test.ts'"));

const citizen = (): Citizen => ({
  id: 1, name: 'مواطن', householdId: 10, birthMonth: -360,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 500, opinionOfKing: 0,
  needHistory7: [80, 80, 80], cvFiled: false, cvFiledMonth: null,
  deniedLandMonth: null, illness: null, memories: [],
  traits: { ambition: 'balanced' } as Citizen['traits'],
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
} as Citizen);
const assess = (arrears: number, arrearsSilver: number) =>
  assessHousehold(10, [citizen()], {
    totalMonths: 10, satisfaction: 55, reputation: 55,
    taxPolicy: { mode: 'none', percent: 0 },
    arrears, arrearsSilver,
  } as DefectionContext);

const none = assess(0, 0);
const halfOnly = assess(0, 0.5);
ok('half-silver arrears hit working family', halfOnly.score < none.score,
  `half=${halfOnly.score} none=${none.score}`);
ok('half-silver arrears named', halfOnly.reasonsAr.some((r) => r.includes('0.5 فضة')),
  halfOnly.reasonsAr.join('|'));

const mixed = assess(2, 98.5);
ok('mixed arrears named with half',
  mixed.reasonsAr.some((r) => r.includes('2 ذهب و98.5 فضة')),
  mixed.reasonsAr.join('|'));

const forged = assess(0, 5000);
ok('forged silver clamped at 99.5',
  forged.reasonsAr.some((r) => r.includes('99.5 فضة')),
  forged.reasonsAr.join('|'));

ok('no arrears no arrears reason',
  !none.reasonsAr.some((r) => r.includes('متأخرات')), none.reasonsAr.join('|'));
ok('arrears reasons under 12 words',
  [...halfOnly.reasonsAr, ...mixed.reasonsAr, ...forged.reasonsAr]
    .every((r) => words(r) < 12),
  [...halfOnly.reasonsAr, ...mixed.reasonsAr].join('|'));

// Live ctx threading keeps the half (monthly early exit + audit risk).
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok('monthly ctx keeps half silver', monthly.includes('Math.min(99.5'));
const audit = readFileSync('src/game/integrationAudit.ts', 'utf8');
ok('audit ctx keeps half silver', audit.includes('Math.min(99.5'));

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31530 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
