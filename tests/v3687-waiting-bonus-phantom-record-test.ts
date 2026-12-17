// V3.687: the labor-queue waiting bonus read the raw job record —
// a CV holder with a phantom/stopped record (fake crown, degraded
// crown, crown-on-private, private second slot, owner's wife,
// slotless) sits in the active CV queue (V3.670) and is eligible
// for private hiring (V3.686), yet earned no waiting points, so an
// identical clean candidate who filed today outranked him after
// months of waiting. Only a registered working seat
// (workerCounts law, V3.611) earns no waiting bonus.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runPrivateLaborMatching } from '../src/game/privateJobs';
import { scoreCitizenForTheme } from '../src/game/laborOffice';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.687', parseFloat(GAME_VERSION.slice(1)) >= 3.687, GAME_VERSION);

const state = createFreshGameState();
const TM = 24;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0], id, spouseId: null, parentIds: null,
    birthMonth: -360, jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, jobSinceMonth: null, cvFiled: true,
    cvFiledMonth: TM, wealth: 500, ...patch,
  } as Citizen;
}
function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1, ...patch,
  } as Cube;
}

// Target private bakery (owner 1) hires one hand. Candidate 3 filed
// 10 months ago but holds a phantom/stopped record; candidate 2 is
// identical and clean but filed this month. Waiting must win.
function fixture(kind: string) {
  const target = cube({ id: 10, themeId: 'bakery', privateOwnerId: 1 });
  const phantom = cube({
    id: 20, themeId: 'bakery',
    degraded: kind === 'degradedCrown',
    privateOwnerId: ['crownOnPrivate', 'privateSecond', 'wife'].includes(kind) ? 4 : null,
  });
  const waiter = citizen(3, {
    cvFiledMonth: TM - 10,
    spouseId: kind === 'wife' ? 4 : null,
    employerId: ['privateSecond', 'wife'].includes(kind) ? 4 : null,
    jobCubeId: kind === 'fakeCrown' || kind === 'slotless' ? 9999 : 20,
    jobSlot: kind === 'privateSecond' ? 1 : kind === 'slotless' ? null : 0,
    jobThemeId: 'bakery',
  });
  const citizens = [
    citizen(1, { cvFiled: false }), citizen(2, {}), waiter,
    citizen(4, { cvFiled: false, spouseId: kind === 'wife' ? 3 : null }),
  ];
  return { cubes: [target, phantom], citizens };
}
const hiredId = (kind: string) => {
  const f = fixture(kind);
  const r = runPrivateLaborMatching({
    cubes: f.cubes, citizens: f.citizens, privateAds: [], totalMonths: TM,
  });
  return r.citizens.find((c) => c.jobCubeId === 10 && c.employerId === 1)?.id ?? null;
};

for (const kind of ['fakeCrown', 'degradedCrown', 'crownOnPrivate',
  'privateSecond', 'wife', 'slotless']) {
  ok(`${kind} long waiter outranks clean newcomer`, hiredId(kind) === 3,
    `hired=${hiredId(kind)}`);
}

// Controls: a real working seat earns no waiting bonus, and a clean
// long waiter still earns his.
{
  const worker = citizen(2, { cvFiledMonth: TM - 10, jobCubeId: 20, jobSlot: 0, jobThemeId: 'bakery' });
  const cleanWaiter = citizen(3, { cvFiledMonth: TM - 10 });
  const newcomer = citizen(4, {});
  const working = new Set([2]);
  ok('working seat earns no waiting bonus',
    scoreCitizenForTheme(worker, 'bakery', TM, working) ===
      scoreCitizenForTheme(newcomer, 'bakery', TM, working));
  ok('clean long waiter earns waiting bonus',
    scoreCitizenForTheme(cleanWaiter, 'bakery', TM, working) >
      scoreCitizenForTheme(newcomer, 'bakery', TM, working));
}

console.log(fails ? `${fails} FAIL` : 'v3687 ok');
process.exit(fails ? 1 : 0);
