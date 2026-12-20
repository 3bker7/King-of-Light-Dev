// V3.1365 — the satisfaction housing reason advised «ابنِ بيوت
// جديدة» and routed to build even when a maintenance-stopped
// house stood ready to house people again once its maintenance
// is paid (advisor law V3.1301, population law V3.1363: a stopped
// house is opened first, not replaced). The reason now names it
// and routes to that house.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1365, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31365-housing-reason-stopped-house-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Housing shortage (needs.housing < 100) with the only house
// maintenance-stopped, in either slot.
const view = (opts: { house: boolean; degraded?: boolean; second?: boolean; housing?: number }) => {
  const cubes = base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player', degraded: !!opts.degraded,
        themeId: opts.house && !opts.second ? 'house' : null,
        secondThemeId: opts.house && opts.second ? 'house' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
  const reasons = satisfactionReasons({
    ...base, cubes, citizens: [],
    needs: { ...base.needs, housing: opts.housing ?? 40 },
  });
  return reasons.find((r: any) => r.id === 'housing');
};

const stopped = view({ house: true, degraded: true });
ok('stopped house advice named maintenance-stopped',
  (stopped?.adviceAr ?? '').includes('واقف صيانة'), stopped?.adviceAr ?? '');
ok('stopped house advice does not say build new houses',
  !(stopped?.adviceAr ?? '').includes('ابنِ بيوت جديدة'), stopped?.adviceAr ?? '');
ok('stopped house fix opens that house',
  stopped?.fix?.kind === 'cube' && stopped?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stopped?.fix));

const stoppedSecond = view({ house: true, degraded: true, second: true });
ok('stopped second-slot house advice named maintenance-stopped',
  (stoppedSecond?.adviceAr ?? '').includes('واقف صيانة'),
  stoppedSecond?.adviceAr ?? '');
ok('stopped second-slot fix opens that house',
  stoppedSecond?.fix?.kind === 'cube' &&
    stoppedSecond?.fix?.cubeId === base.cubes[0].id,
  JSON.stringify(stoppedSecond?.fix));

const absent = view({ house: false });
ok('no house advice says build new houses',
  (absent?.adviceAr ?? '').includes('ابنِ بيوت جديدة'), absent?.adviceAr ?? '');
ok('no house fix is build house',
  absent?.fix?.kind === 'build' && absent?.fix?.themeId === 'house',
  JSON.stringify(absent?.fix));

const standing = view({ house: true });
ok('standing full house keeps build advice',
  (standing?.adviceAr ?? '').includes('ابنِ بيوت جديدة'),
  standing?.adviceAr ?? '');
ok('standing full house fix is build house',
  standing?.fix?.kind === 'build' && standing?.fix?.themeId === 'house',
  JSON.stringify(standing?.fix));

const enough = view({ house: true, degraded: true, housing: 100 });
ok('housing enough keeps build advice silent on stopped',
  !(enough?.adviceAr ?? '').includes('واقف صيانة'), enough?.adviceAr ?? '');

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

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31365 ok ${pass}/${pass}`);
if (fail) process.exit(1);
