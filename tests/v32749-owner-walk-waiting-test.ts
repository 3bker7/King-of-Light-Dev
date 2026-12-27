// V3.2749 — Owner walk-speed + waiting defect (dev only,
// before slice 9). Evidence (Ahmed 2026-12-27 18:27 EET):
// «حركتهم سريعه جدا وهو في الوضع السرعه الافتراضي 1» and
// farmer سلمى القيرواني «ينتظر — لا يوجد طريق سالك الآن»
// at 04:39 before her 08:05 flax shift. Proven on V3.2748:
// adult/manager base 2.3, child 2.6, elder 1.25, variation
// +-15%, pace to 1.15 -> max ~3.04 u/s, while the authored
// walk clip is 1.7 u/s (1.04s) and gait was calibrated to
// 2.0; offscreen prayer walkSeconds divided by 2.0. WAITING
// card named no destination, and unreachable re-routes could
// retry every 4-6.5s (partial-path arrival) all night.
// Law: adult/manager 1.7, child 1.9, elder 1.15, variation
// +-5%; gait phase derived from the authored clip; prayer
// walk time at the same 1.7; WAITING card names destination
// + reason from targetThemeId in <12 words; unreachable
// waits are one quiet 25-45s, no milling, layout change or
// phase change recovers at once. No economy number changes;
// public V0.08 untouched; Ahmed device proof owed; no owner
// closure. AUD 0/24. Salma's exact cause is NOT claimed —
// her plan was not inspected.
import { readFileSync } from 'node:fs';
import * as people from '../src/world3d/peopleAgents';
import * as model from '../src/world3d/citizenModel';
import { CELL_SIZE } from '../src/world3d/worldMath';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const wc = (s: string) => s.split(/\s+/).filter(Boolean).length;
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const P: any = people as any;
const M: any = model as any;

ok('version at least V3.2749', Number(GAME_VERSION.replace('V3.', '')) >= 2749, GAME_VERSION);
ok('guard in curated list', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32749-owner-walk-waiting-test.ts'"));

// --- authored clip is the single speed law ---
ok('authored walk speed exported 1.7', M.AUTHORED_WALK_SPEED === 1.7,
  String(M.AUTHORED_WALK_SPEED));
ok('walk clip seconds exported 1.04', M.WALK_CLIP_SECONDS === 1.04,
  String(M.WALK_CLIP_SECONDS));
ok('walkTimeScale at adult base ~1',
  Math.abs(M.walkTimeScale(1.7, 1) - 1) < 0.001,
  String(M.walkTimeScale(1.7, 1)));

// --- base speeds per role ---
ok('getBaseSpeedForRole exported', typeof P.getBaseSpeedForRole === 'function');
const base = (r: string) => P.getBaseSpeedForRole?.(r);
ok('adult base 1.7', base('man') === 1.7 && base('woman') === 1.7 &&
  base('farmer') === 1.7, `${base('man')}/${base('farmer')}`);
ok('manager base 1.7', base('manager') === 1.7, String(base('manager')));
ok('child base 1.9', base('child') === 1.9, String(base('child')));
ok('elder base 1.15', base('elder') === 1.15, String(base('elder')));

// --- measured displacement: 10s at 1x, every adult id ---
ok('citizenWalkSpeed exported', typeof P.citizenWalkSpeed === 'function');
let minS = Infinity, maxS = 0, sum = 0;
for (let id = 1; id <= 400; id++) {
  const s = P.citizenWalkSpeed?.('farmer', id) ?? NaN;
  minS = Math.min(minS, s); maxS = Math.max(maxS, s); sum += s;
}
const meanS = sum / 400;
console.log(`MEASURE adult speed min=${minS.toFixed(3)} mean=${meanS.toFixed(3)} max=${maxS.toFixed(3)} u/s; 10s displacement mean=${(meanS * 10).toFixed(2)}u`);
ok('adult 10s displacement rate within 1.6-1.85 for all ids',
  minS >= 1.6 && maxS <= 1.85, `${minS}..${maxS}`);
ok('tile crossing >= 5.4s at fastest adult',
  CELL_SIZE / maxS >= 5.4, `${CELL_SIZE}/${maxS}=${CELL_SIZE / maxS}`);
let childMax = 0, elderMax = 0;
for (let id = 1; id <= 400; id++) {
  childMax = Math.max(childMax, P.citizenWalkSpeed?.('child', id) ?? NaN);
  elderMax = Math.max(elderMax, P.citizenWalkSpeed?.('elder', id) ?? NaN);
}
console.log(`MEASURE child max=${childMax.toFixed(3)} elder max=${elderMax.toFixed(3)} u/s`);
ok('child max <= 2.0 (was 3.04 with pace)', childMax <= 2.0, String(childMax));
ok('elder max <= 1.21', elderMax <= 1.21, String(elderMax));
ok('speed assignment uses citizenWalkSpeed (both sites)',
  (src.match(/citizenWalkSpeed\(spec\.role/g) ?? []).length >= 2);
ok('camp speed aligned 1.7', !src.includes('speed: 2.25') &&
  src.includes('speed: AUTHORED_WALK_SPEED'));
const neighbourSrc = readFileSync('src/world3d/neighbourPeopleWalk.ts', 'utf8');
ok('neighbour walker speed aligned <=1.85',
  !neighbourSrc.includes('1.6 + nextRand(w) * 0.8') &&
  neighbourSrc.includes('AUTHORED_WALK_SPEED'));

// --- gait cadence derived from authored clip ---
const gait = (r: string) => P.gaitPhasePerUnit(r);
const derived = (2 * Math.PI) / (1.7 * 1.04);
ok('adult gait derived from authored clip',
  Math.abs(gait('man') - derived) < 0.001, `${gait('man')} vs ${derived}`);
ok('manager gait = adult', Math.abs(gait('manager') - gait('man')) < 0.001);
ok('child gait = adult / 0.6 stature',
  Math.abs(gait('child') - gait('man') / 0.6) < 0.001);
const cadence = gait('man') * meanS / Math.PI; // steps per second
console.log(`MEASURE adult cadence=${cadence.toFixed(3)} steps/s walkTimeScale=${M.walkTimeScale(meanS, 1).toFixed(3)}`);
ok('adult cadence <= 2.2 steps/s', cadence <= 2.2, String(cadence));
ok('walkTimeScale at mean adult speed ~1',
  Math.abs(M.walkTimeScale(meanS, 1) - 1) <= 0.05);

// --- commute / prayer windows still reachable at 1.7 ---
const commuteRealSec = 30 * CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_MINUTE;
const commuteReach = commuteRealSec * minS;
console.log(`MEASURE commute window=${commuteRealSec}s reach=${commuteReach.toFixed(1)}u at slowest adult`);
ok('30 game-min commute reaches >= 110u (kingdom 120 wide)',
  commuteReach >= 110, String(commuteReach));
ok('offscreen prayer walkSeconds uses authored speed',
  src.includes('pathLen / AUTHORED_WALK_SPEED') &&
  !src.includes('pathLen / 2.0'));

// --- WAITING card names destination + reason, <12 words ---
ok('waitingDestinationText exported',
  typeof P.waitingDestinationText === 'function');
const wt = (t: string | null, f = false) =>
  P.waitingDestinationText?.(t, f) ?? '';
ok('waiting home text', wt('house') === 'ينتظر — لا طريق سالك إلى بيته الآن', wt('house'));
ok('waiting home text female (Salma case)',
  wt('house', true) === 'تنتظر — لا طريق سالك إلى بيتها الآن', wt('house', true));
ok('waiting mosque text',
  wt('mosque') === 'ينتظر — لا طريق سالك إلى المسجد الآن', wt('mosque'));
ok('waiting flax field text names the field',
  wt('flax_farm', true) === 'تنتظر — لا طريق سالك إلى مزرعة الكتان الآن',
  wt('flax_farm', true));
ok('waiting null falls back to plain no-path',
  wt(null) === P.WAITING_NO_PATH_TEXT, wt(null));
const themes = Object.keys(P.THEME_GOING_TEXT ?? {});
const longTexts = themes.filter((t) => wc(wt(t)) >= 12 || wc(wt(t, true)) >= 12);
ok('every theme waiting text <12 words', themes.length > 20 &&
  longTexts.length === 0, longTexts.join(','));
ok('card WAITING branch uses destination text',
  src.includes('waitingDestinationText(a.targetThemeId, a.isFemale)'));

// --- quiet wait: one 25-45s retry, no short re-route loop ---
ok('waitingRetrySeconds exported',
  typeof P.waitingRetrySeconds === 'function');
let rMin = Infinity, rMax = 0;
for (let id = 1; id <= 400; id++) {
  for (const day of [1, 2, 30]) {
    const r = P.waitingRetrySeconds?.(id, day) ?? NaN;
    rMin = Math.min(rMin, r); rMax = Math.max(rMax, r);
  }
}
console.log(`MEASURE waiting retry range=${rMin.toFixed(1)}..${rMax.toFixed(1)}s`);
ok('retry wait within 25-45s', rMin >= 25 && rMax <= 45, `${rMin}..${rMax}`);
ok('no short 4-6.5s unreachable re-route remains',
  !/WAITING';\s*\n\s*a\.stateTimer = 4\.0/.test(src) &&
  !src.includes('stateTimer = 4.0;'));
ok('routeAgentTo unreachable waits use waitingRetrySeconds',
  (src.match(/waitingRetrySeconds\(agent\.id, this\.gameDay\)/g) ?? []).length >= 3);
ok('partial-path arrival waits use waitingRetrySeconds',
  (src.match(/waitingRetrySeconds\(a\.id, this\.gameDay\)/g) ?? []).length >= 2);
ok('quiet wait: unreachable WAITING does not mill',
  src.includes("a.state === 'WAITING' && !a.pathReachable") &&
  /stepMill\(a: LivingAgent, dt: number\)[^{]*\{[^}]*WAITING/.test(src));
// recovery: layout change clears failure memory + wakes waiter;
// phase change enforces transition immediately.
ok('layout change wakes waiter at once (recovery)',
  src.includes('a.stateTimer = Math.min(a.stateTimer, 0.5)') &&
  src.includes('a.failedDestKey = null'));
ok('phase change interrupts quiet wait',
  src.includes('if (phase !== a.lastSchedulePhase)') &&
  src.includes('this.enforceScheduleTransition(a)'));
// sleep loop fixture: 8h game night = 1200 real s; retries at
// >=25s bound re-routes to <=48, each a quiet stand, no walk.
const nightRetries = Math.floor(1200 / Math.max(rMin, 0.001));
ok('sleep-night re-routes bounded (<=48, was ~185 at 6.5s)',
  nightRetries <= 48, String(nightRetries));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
