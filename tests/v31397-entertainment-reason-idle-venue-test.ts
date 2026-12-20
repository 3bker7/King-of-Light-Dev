// V3.1397 — the satisfaction daily-life reason, with a staffed
// cafe beside a crewless/stopped theater, gave generic advice
// and routed to the working cafe, even though the idle theater
// is the missing entertainment type the advisor opens first
// (V3.1335). The reason now names that idle venue (either half)
// and routes to it. A duplicate idle type already serving adds
// no bonus and stays unnamed; full entertainment stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1397, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31397-entertainment-reason-idle-venue-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const elders = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -65,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
// Same fixture as v31335: staffed cafe at 130:1, stocked so the
// empty-kitchen law (V3.1368) does not mask this defect.
const fresh: any = {
  ...base,
  needs: { ...base.needs, entertainment: 55 },
  chains: { ...base.chains, stores: { ...base.chains.stores, '143:0': { clothes: 20 }, '119:1': { crops: 10 }, '129:0': { crops: 10 }, '130:1': { drink: 3 } } },
  citizens: [...base.citizens, ...elders],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 118 ? { ...c, secondThemeId: 'school' }
    : c.id === 143 ? { ...c, themeId: 'clothing_shop' }
    : c.id === 130 ? { ...c, secondThemeId: 'cafe' } : c),
};
const reason = (s: any) =>
  satisfactionReasons(s).find((r: any) => r.id === 'entertainment');

// Crewless theater beside the staffed cafe.
const crewless: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 131 ? { ...c, secondThemeId: 'theater' } : c),
};
const crewlessReason = reason(crewless);
ok('crewless theater beside cafe named crewless',
  (crewlessReason?.adviceAr ?? '').includes('مسرح بلا طاقم'),
  crewlessReason?.adviceAr ?? '');
ok('crewless theater fix opens that theater',
  crewlessReason?.fix?.kind === 'cube' &&
    (crewlessReason?.fix as any)?.cubeId === 131,
  JSON.stringify(crewlessReason?.fix));

// Maintenance-stopped theater beside the staffed cafe.
const stopped: any = {
  ...crewless,
  cubes: crewless.cubes.map((c: any) =>
    c.id === 131 ? { ...c, degraded: true } : c),
};
const stoppedReason = reason(stopped);
ok('stopped theater beside cafe named maintenance-stopped',
  (stoppedReason?.adviceAr ?? '').includes('مسرح واقف صيانة'),
  stoppedReason?.adviceAr ?? '');
ok('stopped theater fix opens that theater',
  stoppedReason?.fix?.kind === 'cube' &&
    (stoppedReason?.fix as any)?.cubeId === 131,
  JSON.stringify(stoppedReason?.fix));

// Working cafe alone keeps the generic advice and its own route.
const alone = reason(fresh);
ok('working cafe alone keeps generic advice',
  !(alone?.adviceAr ?? '').includes('بلا طاقم') &&
    !(alone?.adviceAr ?? '').includes('واقف صيانة'),
  alone?.adviceAr ?? '');
ok('working cafe alone fix opens it',
  alone?.fix?.kind === 'cube' && (alone?.fix as any)?.cubeId === 130,
  JSON.stringify(alone?.fix));

// An idle duplicate cafe adds no bonus (type already serving):
// it must not be named as the cure.
const duplicate: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === 131 ? { ...c, secondThemeId: 'cafe', degraded: true } : c),
};
const duplicateReason = reason(duplicate);
ok('idle duplicate cafe not named',
  !(duplicateReason?.adviceAr ?? '').includes('واقف صيانة'),
  duplicateReason?.adviceAr ?? '');

// Full entertainment stays silent on the idle theater.
const full = reason({
  ...stopped, needs: { ...stopped.needs, entertainment: 100 },
});
ok('full entertainment silent on idle theater',
  !(full?.adviceAr ?? '').includes('واقف صيانة'),
  full?.adviceAr ?? '');

for (const line of [crewlessReason?.adviceAr ?? '',
  stoppedReason?.adviceAr ?? '', alone?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line), line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31397 ok ${pass}/${pass}`);
if (fail) process.exit(1);
