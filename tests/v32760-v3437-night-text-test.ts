// V3.2760 — v3437 night band + office text truth (dev only).
// Proven at head V3.2759: legacy v3437 failed 3 asserts.
// (1) Night 21:49 demanded stale bright env 0.5..0.6,
// exposure 0.95..1.05, sun 0.5..0.8; later deliberate darker
// readable band is env 0.25..0.45, exposure 0.82..0.9, sun
// 0.25..0.38, lamps full night/off noon. Live 0.34/0.88/0.34.
// (2) Housing pin demanded raw `{housingQueue.length} طلب`;
// current face uses requestsCountAr (Arabic counted noun,
// zero still shown first with «لا طلبات سكن معلّقة حاليًا.»).
// (3) Labor pin demanded raw «المقاعد الشاغرة: {...}»;
// current face agrees noun via countedVerbAr + vacantSeats-
// CountAr, seekers first, repair route when no vacant seat.
// No behaviour/economy/Firebase change. Public V0.08
// untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { requestsCountAr, vacantSeatsCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2760',
  Number(GAME_VERSION.replace('V3.', '')) >= 2760, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32760-v3437-night-text-test.ts'"));
const legacy = readFileSync('tests/v3437-suite-crown-housing-night-test.ts', 'utf8');
ok('legacy no longer demands stale bright-night ranges',
  !/envIntensity >= 0\.5/.test(legacy) &&
  !/exposure >= 0\.95/.test(legacy) &&
  !/sunIntensity >= 0\.5/.test(legacy));
ok('legacy measures later darker-night band',
  /envIntensity >= 0\.25 && night\.envIntensity <= 0\.45/.test(legacy) &&
  /exposure >= 0\.82 && night\.exposure <= 0\.9/.test(legacy) &&
  /sunIntensity >= 0\.25 && night\.sunIntensity <= 0\.38/.test(legacy));
ok('legacy housing pin follows counted-noun face',
  legacy.includes('قائمة انتظار الإسكان: {requestsCountAr(housingQueue.length)}'));
ok('legacy labor pin follows agreeing-noun face',
  legacy.includes("countedVerbAr(workerCounts.vacant, 'المقعد الشاغر'") &&
  legacy.includes('vacantSeatsCountAr(workerCounts.vacant)'));

const night = evaluateSkyState(21 * 3600 + 49 * 60);
ok('21:49 full night, lamps full, stars on',
  night.darkness === 1 && night.isNight && night.lampGlow === 1 && night.starOpacity > 0.5);
ok('21:49 env/exposure/sun inside later band',
  night.envIntensity >= 0.25 && night.envIntensity <= 0.45 &&
  night.exposure >= 0.82 && night.exposure <= 0.9 &&
  night.sunIntensity >= 0.25 && night.sunIntensity <= 0.38,
  `${night.envIntensity}/${night.exposure}/${night.sunIntensity}`);
const noon = evaluateSkyState(12 * 3600);
ok('noon anchor untouched, lamps off',
  noon.darkness === 0 && noon.lampGlow === 0 && noon.envIntensity > 0.8);

const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('housing queue count first, zero named plainly',
  overlay.includes('قائمة انتظار الإسكان: {requestsCountAr(housingQueue.length)}') &&
  overlay.includes('لا طلبات سكن معلّقة حاليًا.'));
ok('labor seekers/vacant first with repair route',
  overlay.includes('seekersCountAr(activeCvs.length)') &&
  overlay.includes('ابنِ منشأة أو وافق على استثمار المواطنين.'));
ok('zero counts render as words, not blank',
  requestsCountAr(0).length > 0 && vacantSeatsCountAr(0).length > 0,
  `${requestsCountAr(0)}/${vacantSeatsCountAr(0)}`);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
}
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
