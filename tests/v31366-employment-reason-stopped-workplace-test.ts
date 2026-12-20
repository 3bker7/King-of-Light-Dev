// V3.1366 — the satisfaction employment reason advised opening
// new projects and routed to the advisor even when a
// maintenance-stopped workplace stood ready to employ people
// again once its maintenance is paid (advisor law V3.1303,
// population law V3.1364: a stopped workplace is opened first,
// not replaced). The reason now names it and routes there.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1366, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31366-employment-reason-stopped-workplace-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One unemployed working-age adult; the only workplace may be
// maintenance-stopped, in either slot.
const view = (opts: { shop: boolean; degraded?: boolean; second?: boolean }) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded: !!opts.degraded,
        themeId: opts.shop && !opts.second ? 'shop' : null,
        secondThemeId: opts.shop && opts.second ? 'shop' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.slice(0, 1).map((c: any) => ({
    ...c,
    birthMonth: base.totalMonths - 30,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
  }));
  const reasons = satisfactionReasons({
    ...base, cubes, citizens, population: citizens.length,
  });
  return reasons.find((r: any) => r.id === 'employment');
};

const stopped = view({ shop: true, degraded: true });
ok('stopped workplace advice named maintenance-stopped',
  (stopped?.adviceAr ?? '').includes('واقف صيانة'), stopped?.adviceAr ?? '');
ok('stopped workplace advice does not say open new projects',
  !(stopped?.adviceAr ?? '').includes('افتح مشاريع'), stopped?.adviceAr ?? '');
ok('stopped workplace fix opens that workplace',
  stopped?.fix?.kind === 'cube' && stopped?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stopped?.fix));

const stoppedSecond = view({ shop: true, degraded: true, second: true });
ok('stopped second-slot advice named maintenance-stopped',
  (stoppedSecond?.adviceAr ?? '').includes('واقف صيانة'),
  stoppedSecond?.adviceAr ?? '');
ok('stopped second-slot fix opens that workplace',
  stoppedSecond?.fix?.kind === 'cube' &&
    stoppedSecond?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stoppedSecond?.fix));

const absent = view({ shop: false });
ok('no workplace advice says open new projects',
  (absent?.adviceAr ?? '').includes('افتح مشاريع'), absent?.adviceAr ?? '');
ok('no workplace fix is advisor',
  absent?.fix?.kind === 'advisor', JSON.stringify(absent?.fix));

const standing = view({ shop: true });
ok('standing workplace keeps new-projects advice',
  (standing?.adviceAr ?? '').includes('افتح مشاريع'), standing?.adviceAr ?? '');
ok('standing workplace fix is advisor',
  standing?.fix?.kind === 'advisor', JSON.stringify(standing?.fix));

for (const line of [stopped?.adviceAr ?? '', stoppedSecond?.adviceAr ?? '',
  absent?.adviceAr ?? '', standing?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31366 ok ${pass}/${pass}`);
if (fail) process.exit(1);
