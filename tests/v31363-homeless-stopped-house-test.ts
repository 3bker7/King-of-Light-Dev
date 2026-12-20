// V3.1363 — the population dashboard told homeless citizens
// «ابنِ بيوت» even when a maintenance-stopped house stood
// ready to reopen (advisor law V3.1301: a stopped house is
// opened first, not replaced). The homeless stat advice/fix
// and the summary now name the stopped house.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1363, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31363-homeless-stopped-house-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One homeless pensioner: no job/sick branches compete, the
// summary reaches the homeless line first anyway.
const view = (opts: { house: boolean; degraded?: boolean; second?: boolean }) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded: !!opts.degraded,
        themeId: opts.house && !opts.second ? 'house' : null,
        secondThemeId: opts.house && opts.second ? 'house' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
  const citizens = base.citizens.slice(0, 1).map((c: any) => ({
    ...c,
    birthMonth: base.totalMonths - 70 * 12,
    homeCubeId: null, hotelCubeId: null, spouseId: null,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard(
    { ...base, cubes, citizens, population: citizens.length });
  const stat = dash.stats.find((s: any) => s.id === 'homeless');
  return { summary: dash.adviceAr, stat };
};

const stopped = view({ house: true, degraded: true });
ok('stopped house summary named maintenance-stopped',
  stopped.summary.includes('واقف صيانة'), stopped.summary);
ok('stopped house summary does not say build houses',
  !stopped.summary.includes('ابنِ بيوت'), stopped.summary);
ok('stopped house stat advice named maintenance-stopped',
  (stopped.stat?.adviceAr ?? '').includes('واقف صيانة'),
  stopped.stat?.adviceAr ?? '');
ok('stopped house fix opens that house',
  stopped.stat?.fix?.kind === 'cube' &&
    stopped.stat?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stopped.stat?.fix));

const stoppedSecond = view({ house: true, degraded: true, second: true });
ok('stopped second-slot house summary named maintenance-stopped',
  stoppedSecond.summary.includes('واقف صيانة'), stoppedSecond.summary);
ok('stopped second-slot fix opens that house',
  stoppedSecond.stat?.fix?.kind === 'cube' &&
    stoppedSecond.stat?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stoppedSecond.stat?.fix));

const absent = view({ house: false });
ok('no house summary advises building houses',
  absent.summary.includes('ابنِ بيوت'), absent.summary);
ok('no house fix arms building a house',
  absent.stat?.fix?.kind === 'build' &&
    absent.stat?.fix?.themeId === 'house',
  JSON.stringify(absent.stat?.fix));

const standing = view({ house: true });
ok('standing house keeps build advice',
  standing.summary.includes('ابنِ بيوت'), standing.summary);

for (const line of [stopped.summary, stoppedSecond.summary,
  absent.summary, standing.summary, stopped.stat?.adviceAr ?? '']) {
  ok('line under 12 words',
    line.split(/\s+/).filter(Boolean).length < 12, line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31363 ok ${pass}/${pass}`);
if (fail) process.exit(1);
