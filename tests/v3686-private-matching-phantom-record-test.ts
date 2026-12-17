// V3.686: private labor matching excluded ANY raw jobCubeId record
// before the CV check — a fake-crown, degraded-crown, crown-on-
// private, private-second-slot, owner's-wife or slotless record kept
// a CV holder out of private hiring forever, so a private workplace
// stayed unstaffed despite real job-seekers. Only a registered
// working seat (workerCounts law, V3.611) is protected from poaching;
// phantom/stopped holders with a CV are eligible, like crown
// matching V3.672 and the crown staffing pool V3.685. A phantom
// second-slot record also claimed the workplace's ad in sync.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runPrivateLaborMatching } from '../src/game/privateJobs';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.686', parseFloat(GAME_VERSION.slice(1)) >= 3.686, GAME_VERSION);

const state = createFreshGameState();
const TM = 12;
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

// Target private farm (owner 1) hires; phantom cube 20 / owner 4.
function fixture(kind: string) {
  const target = cube({ id: 10, themeId: 'farm', privateOwnerId: 1 });
  const phantom = cube({
    id: 20, themeId: 'farm',
    degraded: kind === 'degradedCrown',
    privateOwnerId: ['crownOnPrivate', 'privateSecond', 'wife', 'realPrivate'].includes(kind) ? 4 : null,
  });
  const mk = (id: number): Citizen => citizen(id, {
    spouseId: kind === 'wife' ? 4 : null,
    employerId: ['privateSecond', 'wife', 'realPrivate'].includes(kind) ? 4 : null,
    jobCubeId: kind === 'fakeCrown' || kind === 'slotless' ? 9999 : 20,
    jobSlot: kind === 'privateSecond' ? 1 : kind === 'slotless' ? null : 0,
    jobThemeId: 'farm',
  });
  const citizens = [
    citizen(1, { cvFiled: false }), mk(2), mk(3),
    citizen(4, { cvFiled: false, spouseId: kind === 'wife' ? 2 : null }),
  ];
  return { target, cubes: [target, phantom], citizens };
}
const hiredIntoTarget = (kind: string) => {
  const f = fixture(kind);
  const r = runPrivateLaborMatching({
    cubes: f.cubes, citizens: f.citizens, privateAds: [], totalMonths: TM,
  });
  return r.citizens.some((c) => (c.id === 2 || c.id === 3) && c.jobCubeId === 10 && c.employerId === 1);
};

for (const kind of ['fakeCrown', 'degradedCrown', 'crownOnPrivate',
  'privateSecond', 'wife', 'slotless']) {
  ok(`${kind} CV holder is eligible for private hiring`, hiredIntoTarget(kind));
}
ok('real private employee still not poached', !hiredIntoTarget('realPrivate'));
ok('real crown worker still not poached', !hiredIntoTarget('realCrown'));

console.log(fails ? `${fails} FAIL` : 'v3686 ok');
process.exit(fails ? 1 : 0);
