// V3.1364 — the population dashboard told unemployed citizens
// «افتح شغل جديد» even when a maintenance-stopped workplace
// stood ready to reopen (advisor law V3.1303: a stopped
// workplace is opened first, not replaced). The unemployed
// stat advice/fix and the summary now name it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1364, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31364-unemployed-stopped-workplace-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One housed unemployed adult: homeless/sick branches stay
// silent, the summary reaches the unemployed line.
const view = (opts: { shop: boolean; degraded?: boolean; second?: boolean }) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', degraded: false, themeId: 'house', secondThemeId: null }
    : i === 1
      ? {
          ...c, owner: 'player', degraded: !!opts.degraded,
          themeId: opts.shop && !opts.second ? 'shop' : null,
          secondThemeId: opts.shop && opts.second ? 'shop' : null,
        }
      : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.slice(0, 1).map((c: any) => ({
    ...c,
    birthMonth: base.totalMonths - 30,
    homeCubeId: base.cubes[0].id, hotelCubeId: null, spouseId: null,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  const stat = dash.stats.find((s: any) => s.id === 'unemployed');
  return { summary: dash.adviceAr, stat };
};

const stopped = view({ shop: true, degraded: true });
ok('stopped workplace summary named maintenance-stopped',
  stopped.summary.includes('واقف صيانة'), stopped.summary);
ok('stopped workplace summary does not say open new work',
  !stopped.summary.includes('افتح شغل جديد'), stopped.summary);
ok('stopped workplace stat advice named maintenance-stopped',
  (stopped.stat?.adviceAr ?? '').includes('واقف صيانة'),
  stopped.stat?.adviceAr ?? '');
ok('stopped workplace fix opens that workplace',
  stopped.stat?.fix?.kind === 'cube' &&
    stopped.stat?.fix?.cubeId === base.cubes[1].id,
  JSON.stringify(stopped.stat?.fix));

const stoppedSecond = view({ shop: true, degraded: true, second: true });
ok('stopped second-slot workplace summary named maintenance-stopped',
  stoppedSecond.summary.includes('واقف صيانة'), stoppedSecond.summary);
ok('stopped second-slot fix opens that workplace',
  stoppedSecond.stat?.fix?.kind === 'cube' &&
    stoppedSecond.stat?.fix?.cubeId === base.cubes[1].id,
  JSON.stringify(stoppedSecond.stat?.fix));

const absent = view({ shop: false });
ok('no workplace summary advises opening new work',
  absent.summary.includes('افتح شغل جديد'), absent.summary);
ok('no workplace fix is investment',
  absent.stat?.fix?.kind === 'investment',
  JSON.stringify(absent.stat?.fix));

const standing = view({ shop: true });
ok('standing shop keeps new-work advice',
  standing.summary.includes('افتح شغل جديد'), standing.summary);

for (const line of [stopped.summary, stoppedSecond.summary,
  absent.summary, standing.summary, stopped.stat?.adviceAr ?? '']) {
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31364 ok ${pass}/${pass}`);
if (fail) process.exit(1);
