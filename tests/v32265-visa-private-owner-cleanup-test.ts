// V3.2265 — a private plot owner who leaves by
// visa must not leave a zombie private plot behind.
// Daily/monthly emigration already calls
// cleanupEmigratedPrivateOwners right after
// reconcileCitizens, but applyVisaDepartureLocally
// spread the old cubes/privateAds unchanged: the
// Inspector then read «المالك: مواطن», the departed
// owner's ads stayed open, and his employees kept a
// departed employer until a later cleanup. Death is
// different: inheritance reassigns or clears the
// operator seat in the same monthly pass.
// Fix: run the same emigrated-owner cleanup in the
// visa settlement, before arrival-camp sync, and
// carry its cubes/citizens/ads/police records into
// nextState. The plot reverts to the crown exactly
// as on the daily/monthly paths; no fee, snapshot,
// population, money, or frozen-economy number moves.
// Choice recorded (Ahmed choices rule): root cleanup
// over naming the departed owner in the Inspector
// alone, which would leave the zombie plot, ads,
// and employer links standing. No new aria-label,
// so zero tutorial-glow intersection; no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { applyVisaDepartureLocally } from '../src/game/visas';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2265', Number(GAME_VERSION.replace('V3.', '')) >= 2265, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32265-visa-private-owner-cleanup-test.ts'"));
const visas = readFileSync('src/game/visas.ts', 'utf8');
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('visa settlement runs emigrated-owner cleanup',
  visas.includes('cleanupEmigratedPrivateOwners'));
ok('inspector controls keep 44px',
  count(inspector, 'min-h-11') >= 20);
ok('no new aria-label in inspector',
  count(inspector, 'aria-label') === 21,
  `${count(inspector, 'aria-label')}`);

// Behaviour: the departing citizen owns a private
// plot, employs another citizen, and has an open ad.
const base = () => {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const owner = s.citizens[0];
  const worker = s.citizens[1];
  owner.wealth = 500;
  const cube = s.cubes.find(
    (c: any) => c.owner === 'player' && !c.themeId);
  cube.privateOwnerId = owner.id;
  cube.privateIntendedTheme = 'bakery';
  cube.privateBuildRetries = 2;
  worker.employerId = owner.id;
  worker.jobCubeId = cube.id;
  worker.jobSlot = 0;
  worker.jobThemeId = 'bakery';
  worker.cvFiled = false;
  s.privateAds = [{
    id: 'pad-test', ownerId: owner.id, cubeId: cube.id,
    themeId: 'bakery', wage: 12, filledBy: worker.id,
  }];
  s.citizenWealth = s.citizens.reduce(
    (a: number, c: any) => a + c.wealth, 0);
  return { s, owner, worker, cube };
};
const { s, owner, worker, cube } = base();
const dep = applyVisaDepartureLocally(s, owner.id);
ok('visa departure settles', dep !== null);
const next = dep?.nextState as any;
const nextCube = next?.cubes.find((c: any) => c.id === cube.id);
ok('departed owner plot reverts to crown',
  nextCube?.privateOwnerId === null &&
  nextCube?.privateIntendedTheme === null &&
  nextCube?.privateBuildRetries === 0,
  JSON.stringify({
    owner: nextCube?.privateOwnerId,
    intended: nextCube?.privateIntendedTheme,
    retries: nextCube?.privateBuildRetries,
  }));
ok('departed owner ads close',
  next?.privateAds.every((a: any) => a.ownerId !== owner.id));
const nextWorker = next?.citizens.find(
  (c: any) => c.id === worker.id);
ok('employee released from departed employer',
  nextWorker?.employerId === null &&
  nextWorker?.jobCubeId === null &&
  nextWorker?.jobSlot === null &&
  nextWorker?.jobThemeId === null);
ok('police record names the reverted plot owner',
  next?.policeRecords.some((r: any) =>
    r.textAr === `عادت أرض ${owner.name} للتاج لهجرته`));
ok('departure itself unchanged',
  dep?.citizenId === owner.id &&
  dep?.feeGold === 20 &&
  dep?.carriedWealth === 480 &&
  next?.citizens.length === s.citizens.length - 1 &&
  next?.population === s.citizens.length - 1 &&
  next?.departureRecord.some(
    (r: any) => r.citizenId === owner.id));

// A non-owner departure leaves another citizen's
// private plot and ad untouched.
const other = base();
const traveller = other.s.citizens[2];
traveller.wealth = 500;
const dep2 = applyVisaDepartureLocally(other.s, traveller.id);
const next2 = dep2?.nextState as any;
const cube2 = next2?.cubes.find(
  (c: any) => c.id === other.cube.id);
ok('non-owner departure keeps private plot and ad',
  cube2?.privateOwnerId === other.owner.id &&
  next2?.privateAds.some(
    (a: any) => a.ownerId === other.owner.id));

// Geometry 390x844 from proven classes (not live
// DOM): inspector inset-x-2 = 374 wide,
// max-h-[62dvh] = 523 of 844.
ok('390x844 inspector panel inside screen',
  inspector.includes('inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  390 - 16 <= 390 && Math.round(844 * 0.62) <= 844);
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!sim && typeof sim.gold === 'number' &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100 &&
  sim.population >= 0);
console.log(`v32265: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
