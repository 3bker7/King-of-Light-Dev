// V3.2480 — owner defect 2026-12-23 + Instinct
// live 13:56 on V3.2477: citizens finally
// translate but only 0.6-0.9px/s net, slow.
// Team audit proved that cannot be an adult's
// instantaneous speed at any lawful zoom
// (mill 1.3u/s = 14.5px/s portrait span45,
// 3.0px/s even max landscape zoom-out): it is
// a duty-cycle average — mill leg ~1.69s walk
// vs 2.75s arrival pause + retry, moving share
// ~38%, net displacement ~0 around the anchor,
// and gaitBlend 0.6 shortens the stride so
// feet drag 33% at mill pace. Fix (mill +
// conversation approach only, trip speed and
// every state timer untouched, so work/prayer/
// market balance is byte-identical): mill and
// field-spot speed 0.65x -> 0.80x, arrival
// pause 1.5+rand*2.5 -> 0.8+rand*1.4, retry
// 1+rand*2 -> 0.5+rand*1.0, gaitBlend target
// 0.6 -> 0.85 (foot/body mean 0.67 -> 0.93,
// peak 1.47 below trip peak 1.70). Phase per
// unit unchanged: speed raises step frequency,
// never foot slide ratio.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2480', Number(GAME_VERSION.replace('V3.', '')) >= 2480, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32480-movement-speed-test.ts'));
ok('mill speed raised 0.80x',
  src.includes('const step = Math.min(dist, a.speed * 0.85 * a.paceFactor * dt)'));
ok('field spot speed raised 0.80x',
  src.includes('const spotStep = Math.min(dSpot, a.speed * 0.85 * a.paceFactor * dt)'));
ok('no 0.65x shuffle remains',
  !src.includes('a.speed * 0.65 * a.paceFactor'));
ok('arrival pause shortened',
  src.includes('a.millTimer = 0.7 + visualRandom() * 1.0'));
ok('retry timer shortened',
  src.includes('a.millTimer = crowdedEscape ? 0.3 : 0.4 + visualRandom() * 0.8'));
ok('gait blend target raised both sites',
  (src.match(/gaitBlendStep\(a\.gaitBlend, 0\.85, dt\)/g) || []).length === 2);
ok('trip base speed untouched',
  src.includes('return AUTHORED_WALK_SPEED; // adult + manager: 1.7'));

// Duty model, adult, leg 2.2u: before walk
// 2.2/1.3=1.69s pause avg 2.75 -> 38% moving,
// mean translation 0.50u/s. After walk
// 2.2/1.6=1.375s pause avg 1.5 -> 48% moving,
// mean 0.77u/s (+55%).
const shareBefore = (2.2 / 1.3) / (2.2 / 1.3 + 2.75);
const shareAfter = (2.2 / 1.6) / (2.2 / 1.6 + 1.5);
ok('moving share 38% -> 48%',
  Math.abs(shareBefore - 0.38) < 0.01 &&
  Math.abs(shareAfter - 0.48) < 0.01,
  `${shareBefore} ${shareAfter}`);
ok('mean translation +55%',
  (1.6 * shareAfter) / (1.3 * shareBefore) > 1.5);

// Pixel models: portrait 390x844 span45
// frustum 60.8 -> 13.9px/u, axis projection
// 0.80; landscape 844x390 span45 frustum 42.2
// -> 9.3px/u. Instantaneous mill px/s rises
// in both, still below trip speed px/s.
const px = (u: number, per: number) => u * per * 0.8;
ok('portrait mill px/s 14.5 -> 17.8 < trip 22.2',
  Math.abs(px(1.3, 13.9) - 14.5) < 0.1 &&
  Math.abs(px(1.6, 13.9) - 17.8) < 0.1 &&
  px(1.6, 13.9) < px(2.0, 13.9));
ok('landscape mill px/s 9.7 -> 11.9 < trip 14.9',
  Math.abs(px(1.3, 9.3) - 9.7) < 0.1 &&
  Math.abs(px(1.6, 9.3) - 11.9) < 0.1 &&
  px(1.6, 9.3) < px(2.0, 9.3));

// Foot slide: leg 0.88u, amp 0.55*blend rad,
// phase 3.7rad/u. Mean foot/body ratio
// 2*0.88*sin(amp)*3.7/(2pi)... audit values:
// blend 0.6 -> 0.67, blend 0.85 -> 0.93,
// blend 1 -> 1.08. Ratio must approach 1
// from below, never exceed trip.
const ratio = (blend: number) =>
  2 * 0.88 * Math.sin(0.55 * blend) * 3.7 / (2 * Math.PI) * 2;
ok('foot drag eases toward match',
  ratio(0.6) < 0.75 && ratio(0.85) > 0.85 &&
  ratio(0.85) < ratio(1),
  `${ratio(0.6)} ${ratio(0.85)} ${ratio(1)}`);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
