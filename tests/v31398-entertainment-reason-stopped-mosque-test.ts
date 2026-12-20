// V3.1398 — the satisfaction daily-life reason, with the only
// mosque maintenance-stopped, gave generic advice and routed to
// the working cafe (or a new cafe), even though a stopped mosque
// grants none of its +30 (people.ts: degraded is not standing)
// and the advisor opens it first instead of replacing it
// (V3.1308). The reason now names the stopped mosque (either
// half) and routes to it. A standing mosque beside it keeps the
// old advice; full entertainment stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1398, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31398-entertainment-reason-stopped-mosque-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Same fixture as v31397: staffed cafe at 130:1, stocked so the
// empty-kitchen law (V3.1368) does not mask this defect. Any
// founding mosque is removed so the stopped one is the only one.
const fresh: any = {
  ...base,
  needs: { ...base.needs, entertainment: 55 },
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 }, '130:1': { drink: 3 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) => {
    const cleared = {
      ...c,
      themeId: c.themeId === 'mosque' ? null : c.themeId,
      secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
    };
    return c.id === 118 ? { ...cleared, secondThemeId: 'school' }
      : c.id === 143 ? { ...cleared, themeId: 'clothing_shop' }
      : c.id === 130 ? { ...cleared, secondThemeId: 'cafe' } : cleared;
  }),
};
const reason = (s: any) =>
  satisfactionReasons(s).find((r: any) => r.id === 'entertainment');

// Stopped mosque in the second half beside the staffed cafe.
const stopped: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 131 ? { ...c, secondThemeId: 'mosque', degraded: true } : c),
};
const stoppedReason = reason(stopped);
ok('stopped mosque named maintenance-stopped',
  (stoppedReason?.adviceAr ?? '').includes('مسجد واقف صيانة'),
  stoppedReason?.adviceAr ?? '');
ok('stopped mosque fix opens that mosque',
  stoppedReason?.fix?.kind === 'cube' &&
    (stoppedReason?.fix as any)?.cubeId === 131,
  JSON.stringify(stoppedReason?.fix));

// Stopped mosque in the first half is named the same way.
const stoppedFirst: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 131 ? { ...c, themeId: 'mosque', degraded: true } : c),
};
const stoppedFirstReason = reason(stoppedFirst);
ok('stopped mosque first half named',
  (stoppedFirstReason?.adviceAr ?? '').includes('مسجد واقف صيانة'),
  stoppedFirstReason?.adviceAr ?? '');
ok('stopped mosque first half fix opens it',
  stoppedFirstReason?.fix?.kind === 'cube' &&
    (stoppedFirstReason?.fix as any)?.cubeId === 131,
  JSON.stringify(stoppedFirstReason?.fix));

// A standing mosque beside the stopped one already grants the
// +30: the stopped twin is not named as the cure.
const standingBeside: any = {
  ...stopped,
  cubes: stopped.cubes.map((c: any) =>
    c.id === 128 ? { ...c, secondThemeId: 'mosque', degraded: false } : c),
};
const standingReason = reason(standingBeside);
ok('standing mosque beside stopped not named stopped',
  !(standingReason?.adviceAr ?? '').includes('مسجد واقف صيانة'),
  standingReason?.adviceAr ?? '');

// No mosque at all keeps the old generic advice and cafe route.
const alone = reason(fresh);
ok('no mosque keeps generic advice',
  !(alone?.adviceAr ?? '').includes('واقف صيانة'),
  alone?.adviceAr ?? '');
ok('no mosque fix opens working cafe',
  alone?.fix?.kind === 'cube' && (alone?.fix as any)?.cubeId === 130,
  JSON.stringify(alone?.fix));

// Full entertainment stays silent on the stopped mosque.
const full = reason({
  ...stopped, needs: { ...stopped.needs, entertainment: 100 },
});
ok('full entertainment silent on stopped mosque',
  !(full?.adviceAr ?? '').includes('مسجد واقف صيانة'),
  full?.adviceAr ?? '');

for (const line of [stoppedReason?.adviceAr ?? '',
  stoppedFirstReason?.adviceAr ?? '', alone?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line), line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31398 ok ${pass}/${pass}`);
if (fail) process.exit(1);
