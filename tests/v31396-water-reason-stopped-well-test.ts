// V3.1396 — the satisfaction water reason, with a working well
// beside a maintenance-stopped one and water short, advised
// «زوّد الآبار» and routed to the working well, even though the
// stopped well is ready to draw again once its maintenance is
// paid (advisor law V3.1304/V3.1391: a stopped well is opened
// first, not replaced). The reason now names it and routes to
// that well. Full water stays silent on it as before.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1396, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31396-water-reason-stopped-well-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Working well on cube 0, stopped well on cube 1 (either slot).
const view = (opts: { stopped?: boolean; second?: boolean; water?: number }) => {
  const cubes = base.cubes.map((c: any, i: number) => {
    if (i === 0) return { ...c, owner: 'player', degraded: false, themeId: 'well', secondThemeId: null };
    if (i === 1 && opts.stopped) return {
      ...c, owner: 'player', degraded: true,
      themeId: opts.second ? null : 'well',
      secondThemeId: opts.second ? 'well' : null,
    };
    return { ...c, themeId: null, secondThemeId: null, degraded: false };
  });
  const reasons = satisfactionReasons({
    ...base, cubes, citizens: [], hungerFlag: false,
    needs: { ...base.needs, water: opts.water ?? 40 },
  });
  return reasons.find((r: any) => r.id === 'water');
};

const stopped = view({ stopped: true });
ok('stopped well beside working named maintenance-stopped',
  (stopped?.adviceAr ?? '').includes('واقف صيانة'), stopped?.adviceAr ?? '');
ok('stopped well advice does not say add wells',
  !(stopped?.adviceAr ?? '').includes('زوّد الآبار'), stopped?.adviceAr ?? '');
ok('stopped well fix opens that well',
  stopped?.fix?.kind === 'cube' && stopped?.fix?.cubeId === base.cubes[1].id,
  JSON.stringify(stopped?.fix));

const stoppedSecond = view({ stopped: true, second: true });
ok('stopped second-slot well named maintenance-stopped',
  (stoppedSecond?.adviceAr ?? '').includes('واقف صيانة'),
  stoppedSecond?.adviceAr ?? '');
ok('stopped second-slot fix opens that well',
  stoppedSecond?.fix?.kind === 'cube' &&
    stoppedSecond?.fix?.cubeId === base.cubes[1].id,
  JSON.stringify(stoppedSecond?.fix));

const workingOnly = view({});
ok('working well alone keeps add-wells advice',
  (workingOnly?.adviceAr ?? '').includes('زوّد الآبار'),
  workingOnly?.adviceAr ?? '');
ok('working well alone fix opens it',
  workingOnly?.fix?.kind === 'cube' &&
    workingOnly?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(workingOnly?.fix));

const full = view({ stopped: true, water: 100 });
ok('full water silent on stopped well',
  !(full?.adviceAr ?? '').includes('واقف صيانة'), full?.adviceAr ?? '');

for (const line of [stopped?.adviceAr ?? '', stoppedSecond?.adviceAr ?? '',
  workingOnly?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line), line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31396 ok ${pass}/${pass}`);
if (fail) process.exit(1);
