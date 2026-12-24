// V3.2625 — visible worker seats are claimed round-robin
// across workplaces. V3.2624 made every real seat claimable,
// but the staffed pass still walked workplaces sequentially
// inside workerCap: an early three-seat mine could take all
// three bodies while a later staffed workplace showed no
// worker at all in a large kingdom. Owner law 2026-12-23:
// workers inside or right beside their workplace. The first
// seat of every workplace is now claimed before any second
// seat, and every second before any third; binding still
// requires a registered working citizen at that cube/theme,
// and the global cap plus child reserve still bound the total.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2625', num(GAME_VERSION) >= 2625,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32625-visible-worker-claim-order-test.ts'"));

const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('staffed pass reads visibleWorkerClaimOrder',
  src.includes('visibleWorkerClaimOrder(') &&
  src.includes('staffedWorkSlots.map('));
ok('sequential per-workplace seat loop is gone',
  !src.includes('for (let k = 0; k < ws.count; k++)'));
ok('body still binds to a real seated citizen',
  src.includes('this.workingIds.has(c.id)') &&
  src.includes('c.jobCubeId === ws.spot.cubeId') &&
  src.includes('c.jobThemeId === ws.spot.themeId'));
ok('global cap and child reserve still bound workers',
  src.includes('Math.min(\n      MAX_VISIBLE_AGENTS') &&
  src.includes('visibleChildReserve(targetCount, availableChildCount)') &&
  src.includes('desiredSpecs.length >= workerCap'));

// Integration order (independent audit): the cap is checked
// before every claim attempt, an unbound seat neither eats
// the cap nor breaks the pass, and existing bodies are
// claimed before new ones inside each workplace.
const passStart = src.indexOf('for (const slotIndex of visibleWorkerClaimOrder(');
const passEnd = src.indexOf('// Fill remaining visible citizens', passStart);
const staffedPass = src.slice(passStart, passEnd);
ok('cap checked before each claim attempt',
  passStart >= 0 &&
  staffedPass.indexOf('desiredSpecs.length >= workerCap') >= 0 &&
  staffedPass.indexOf('desiredSpecs.length >= workerCap') <
    staffedPass.indexOf('claimCitizen('));
ok('unbound seat pushes nothing and breaks nothing',
  staffedPass.includes('if (bound) {') &&
  !staffedPass.includes('if (!bound)'));
ok('attempts per workplace bounded by workerCap',
  staffedPass.includes('Math.min(ws.count, workerCap)'));
const claimStart = src.indexOf('const claimCitizen =');
const claimBody = src.slice(claimStart, claimStart + 700);
ok('existing body claimed before a new one',
  claimBody.includes('for (const preferExisting of [true, false])') &&
  claimBody.indexOf('preferExisting') <
    claimBody.indexOf('predicate(c)'));
ok('child reserve subtracted before worker claims',
  src.includes('const workerCap = targetCount -\n' +
    '      visibleChildReserve(targetCount, availableChildCount);'));

const mod: any = await import('../src/world3d/peopleAgents');
const order = mod.visibleWorkerClaimOrder as
  ((counts: readonly number[]) => number[]) | undefined;
ok('visibleWorkerClaimOrder exported', typeof order === 'function');
const labels = (names: string[], counts: number[]) =>
  order?.(counts).map((i) => names[i]).join(',');

// The proven defect shape: early mine must not starve later
// workplaces when the cap cuts inside the worker pass.
ok('first seat of every workplace before any second',
  labels(['mine', 'bakery', 'shop'], [3, 1, 2]) ===
    'mine,bakery,shop,mine,shop,mine',
  labels(['mine', 'bakery', 'shop'], [3, 1, 2]));
ok('cap of three still shows every workplace once',
  labels(['mine', 'bakery', 'shop'], [3, 1, 2])
    ?.split(',').slice(0, 3).join(',') === 'mine,bakery,shop');
ok('three three-seat workplaces claim by rounds',
  labels(['a', 'b', 'c'], [3, 3, 3]) === 'a,b,c,a,b,c,a,b,c',
  labels(['a', 'b', 'c'], [3, 3, 3]));
ok('single workplace keeps every seat',
  labels(['sea'], [2]) === 'sea,sea', labels(['sea'], [2]));
ok('empty workplace list claims nothing',
  order?.([]).length === 0);
ok('zero seats claim nothing',
  labels(['house', 'bakery'], [0, 1]) === 'bakery',
  labels(['house', 'bakery'], [0, 1]));
ok('negative and non-finite seats invent no claim',
  labels(['a', 'b', 'c', 'd'], [-2, Number.NaN,
    Number.POSITIVE_INFINITY, 1]) === 'd',
  labels(['a', 'b', 'c', 'd'], [-2, Number.NaN,
    Number.POSITIVE_INFINITY, 1]));
ok('fractional seats floor like visibleWorkerCount',
  labels(['a', 'b'], [2.9, 1.2]) === 'a,b,a',
  labels(['a', 'b'], [2.9, 1.2]));
const counts = [3, 1, 2];
order?.(counts);
ok('input counts are not mutated',
  counts.join(',') === '3,1,2', counts.join(','));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
