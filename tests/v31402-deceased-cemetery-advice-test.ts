// V3.1402 — the population dashboard's deceased stat carried
// no advice: unburied dead with no cemetery space left the
// summary calm, though the advisor names the cemetery step
// itself (V3.1300: a stopped cemetery is opened, not
// replaced; V3.1306: even beside a full working one). The
// stat and summary now name the real cure and route to it;
// space waiting for burial stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1402, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31402-deceased-cemetery-advice-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// One housed pensioner (no homeless/unemployed/sick/school
// nag ahead of the deceased line); cube 0 carries the
// cemetery variant, cube 1 the house.
const grave = (citizenId: number, cubeId: number | null) => ({
  citizenId, cubeId, slot: cubeId === null ? null : 0,
  buriedMonth: cubeId === null ? null : base.totalMonths,
  visits: 0, lastVisitMonth: null,
});
const view = (opts: {
  cemetery?: 'absent' | 'stopped' | 'stopped-second' | 'working' | 'full-stopped';
  unburied?: number;
}) => {
  const cubes = base.cubes.map((c: any, i: number) => {
    if (i === 0 && opts.cemetery && opts.cemetery !== 'absent') {
      const stopped = opts.cemetery !== 'working';
      return {
        ...c, owner: 'player', degraded: stopped,
        themeId: opts.cemetery === 'stopped-second' ? null : 'cemetery',
        secondThemeId: opts.cemetery === 'stopped-second' ? 'cemetery' : null,
      };
    }
    if (i === 2 && opts.cemetery === 'full-stopped') {
      return { ...c, owner: 'player', degraded: false,
        themeId: 'cemetery', secondThemeId: null };
    }
    if (i === 1) {
      return { ...c, owner: 'player', degraded: false,
        themeId: 'house', secondThemeId: 'house' };
    }
    return { ...c, themeId: null, secondThemeId: null };
  });
  const elder = {
    ...base.citizens[0], id: 1000,
    birthMonth: base.totalMonths - 70,
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: null, inCamp: false, cvFiled: false,
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  };
  const queued = Array.from({ length: opts.unburied ?? 1 },
    (_, i) => grave(2000 + i, null));
  const buried = opts.cemetery === 'full-stopped'
    ? Array.from({ length: 30 }, (_, i) => grave(3000 + i, base.cubes[2].id))
    : [];
  const dash = populationDashboard({
    ...base, cubes, citizens: [elder], population: 1,
    cemetery: { graves: [...buried, ...queued] },
  });
  const dead = dash.stats.find((s: any) => s.id === 'deceased');
  return { advice: dead?.adviceAr ?? '', fix: dead?.fix, dash: dash.adviceAr };
};
const cemeteryId = base.cubes[0].id;

// No cemetery at all: build advice, routed to building one.
const absent = view({ cemetery: 'absent' });
ok('absent cemetery advice names building one',
  absent.advice.includes('مقبرة'), absent.advice);
ok('absent cemetery fix builds cemetery',
  absent.fix?.kind === 'build' && absent.fix?.themeId === 'cemetery',
  JSON.stringify(absent.fix));
ok('absent cemetery summary names it',
  absent.dash.includes('مقبرة'), absent.dash);

// Stopped cemetery (either half): pay maintenance, opened itself.
for (const kind of ['stopped', 'stopped-second'] as const) {
  const stopped = view({ cemetery: kind });
  ok(`${kind} advice names maintenance`,
    stopped.advice.includes('صيانة'), stopped.advice);
  ok(`${kind} fix opens the cemetery`,
    stopped.fix?.kind === 'cube' && stopped.fix?.cubeId === cemeteryId,
    JSON.stringify(stopped.fix));
  ok(`${kind} summary names it`,
    stopped.dash.includes('صيانة'), stopped.dash);
}

// Full working cemetery beside a stopped one: reopening the
// stopped plot beats building new (V3.1306).
const full = view({ cemetery: 'full-stopped' });
ok('full beside stopped advice names maintenance',
  full.advice.includes('صيانة'), full.advice);
ok('full beside stopped fix opens stopped cemetery',
  full.fix?.kind === 'cube' && full.fix?.cubeId === cemeteryId,
  JSON.stringify(full.fix));
ok('full beside stopped summary names it',
  full.dash.includes('صيانة'), full.dash);

// Working cemetery with space: burial is pending, not a defect.
const working = view({ cemetery: 'working' });
ok('working cemetery advice silent', working.advice === '', working.advice);
ok('working cemetery summary calm',
  !working.dash.includes('مقبرة'), working.dash);

// Nobody unburied: no nag without a cemetery.
const none = view({ cemetery: 'absent', unburied: 0 });
ok('no unburied advice silent', none.advice === '', none.advice);
ok('no unburied summary calm', !none.dash.includes('مقبرة'), none.dash);

for (const v of [absent, full, working, none]) {
  for (const line of [v.advice, v.dash]) {
    if (!line) continue;
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31402 ok ${pass}/${pass}`);
if (fail) process.exit(1);
