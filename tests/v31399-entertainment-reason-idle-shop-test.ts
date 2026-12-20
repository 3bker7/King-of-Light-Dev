// V3.1399 — the satisfaction daily-life reason, with a shop
// standing but no worker in it, gave generic advice and routed
// to building a cafe, even though a staffed shop/market grants
// +15 entertainment (people.ts getEntertainmentBreakdown,
// V3.1316 staff law) and the advisor names the workerless shop
// itself (V3.1309). Fresh kingdom proves it: two idle shops,
// entertainment 30 from the mosque alone. The reason now names
// the idle shop/market (either half, unstaffed or maintenance-
// stopped) and routes to it. A staffed twin already grants the
// bonus and silences it; full entertainment stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1399, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31399-entertainment-reason-idle-shop-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const reason = (s: any) =>
  satisfactionReasons(s).find((r: any) => r.id === 'entertainment');

// Fresh kingdom: idle shops at 119:1 and 129:0, nobody seated.
const freshReason = reason(base);
ok('idle shop named workerless',
  (freshReason?.adviceAr ?? '').includes('المحل بلا عامل'),
  freshReason?.adviceAr ?? '');
ok('idle shop fix opens that shop',
  freshReason?.fix?.kind === 'cube' &&
    (freshReason?.fix as any)?.cubeId === 119,
  JSON.stringify(freshReason?.fix));

// Only shop maintenance-stopped (other shop removed).
const stopped: any = {
  ...base,
  cubes: base.cubes.map((c: any) =>
    c.id === 119 ? { ...c, degraded: true }
      : c.id === 129 ? { ...c, themeId: null } : c),
};
const stoppedReason = reason(stopped);
ok('stopped shop named maintenance-stopped',
  (stoppedReason?.adviceAr ?? '').includes('المحل واقف صيانة'),
  stoppedReason?.adviceAr ?? '');
ok('stopped shop fix opens it',
  stoppedReason?.fix?.kind === 'cube' &&
    (stoppedReason?.fix as any)?.cubeId === 119,
  JSON.stringify(stoppedReason?.fix));

// Idle grand market in the second half is named the same way.
const market: any = {
  ...base,
  cubes: base.cubes.map((c: any) =>
    c.id === 119 ? { ...c, secondThemeId: 'grand_market' }
      : c.id === 129 ? { ...c, themeId: null } : c),
};
const marketReason = reason(market);
ok('idle grand market named workerless',
  (marketReason?.adviceAr ?? '').includes('السوق الكبير بلا عامل'),
  marketReason?.adviceAr ?? '');
ok('idle grand market fix opens it',
  marketReason?.fix?.kind === 'cube' &&
    (marketReason?.fix as any)?.cubeId === 119,
  JSON.stringify(marketReason?.fix));

// A staffed shop beside the idle one already grants the +15:
// the idle twin is not named as the cure. Extra adults seat the
// founding shops (staffing auto-assigns by priority); a third
// shop stays idle beside them.
const adults = [900, 901, 902, 903, 904, 905].map((id) => ({
  ...base.citizens[0], id, spouseId: null, birthMonth: -30,
  jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
const staffedBeside: any = {
  ...base,
  citizens: [...base.citizens, ...adults],
  population: base.population + 6,
  cubes: base.cubes.map((c: any) =>
    c.id === 132 ? { ...c, secondThemeId: 'shop' } : c),
};
const staffedReason = reason(staffedBeside);
ok('staffed shop beside idle not named workerless',
  !(staffedReason?.adviceAr ?? '').includes('بلا عامل'),
  staffedReason?.adviceAr ?? '');

// No shop or market at all keeps the old generic advice.
const none: any = {
  ...base,
  cubes: base.cubes.map((c: any) => ({
    ...c,
    themeId: c.themeId === 'shop' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'shop' ? null : c.secondThemeId,
  })),
};
const noneReason = reason(none);
ok('no shop keeps generic advice',
  !(noneReason?.adviceAr ?? '').includes('بلا عامل'),
  noneReason?.adviceAr ?? '');
ok('no shop fix builds cafe',
  noneReason?.fix?.kind === 'build' &&
    (noneReason?.fix as any)?.themeId === 'cafe',
  JSON.stringify(noneReason?.fix));

// Full entertainment stays silent on the idle shop.
const full = reason({
  ...base, needs: { ...base.needs, entertainment: 100 },
});
ok('full entertainment silent on idle shop',
  !(full?.adviceAr ?? '').includes('بلا عامل'),
  full?.adviceAr ?? '');

for (const line of [freshReason?.adviceAr ?? '',
  stoppedReason?.adviceAr ?? '', marketReason?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line), line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31399 ok ${pass}/${pass}`);
if (fail) process.exit(1);
