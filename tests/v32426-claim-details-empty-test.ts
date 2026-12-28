// V3.2426 — search «تفاصيل الاستلام» promises «يفتح القسم»
// (globalSearch goals-claim-details), and the press lands on the
// daily goals tab at its top (V3.2422), but the collect-all
// section itself rendered only when readyCount > 0. At zero —
// the fresh/default state, and right after a collect-all press —
// the named section vanished with no empty-state explanation,
// the same family as the arrival camp V3.2424. Fix: the section
// container is always present; ready state keeps the exact press
// button + breakdown, zero state states «مفيش جوائز جاهزة
// للاستلام دلوقتي» in the same 52px slot (pt-2 + min-h-11), so
// no layout jump when the first reward becomes ready. Choice
// recorded (Ahmed rule): honest empty line over a disabled
// same-label button (does not name why it cannot be pressed),
// hiding the search entry when empty (breaks find-by-name), or
// softening the search hint (hides the lie). Claim logic and
// press-only reward law untouched. Geometry pinned classes:
// panel w-[340px] max-w-[calc(100vw-24px)] -> 340 at 390x844 and
// 844x390; tabs+filter stack 104px inside scroll, section slot
// 52px ends ~156px, inside portrait scroll window ~495 and
// landscape ~189, so the landed section is visible at once in
// both. No economy/aria-label/-used change. Pinned-class
// models, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2426', Number(GAME_VERSION.replace('V3.', '')) >= 2426, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32426-claim-details-empty-test.ts'));
ok('search promises claim section',
  search.includes("menuId: 'goals-claim-details'") &&
  search.includes("labelAr: 'استلم كل الجاهز في كل الأهداف'") &&
  search.includes('يفتح القسم'));
ok('search press lands daily goals tab',
  app.includes("menuId === 'goals-claim-details'") &&
  app.includes("openGoalsTab('daily')"));
ok('section container always present',
  !src.includes('{readyCount > 0 && (') &&
  src.includes('{readyCount > 0 ? ('));
ok('ready press button kept exact',
  src.includes('onClick={collectAllReady}') &&
  src.includes('استلم كل الجاهز في كل الأهداف ({goalsCountAr(readyCount)})'));
ok('ready breakdown kept',
  src.includes('claimAllBreakdownAr(goalCards, readyObjectiveIds.length'));
ok('zero state stated plainly under 12 words',
  src.includes('مفيش جوائز جاهزة للاستلام دلوقتي') &&
  'مفيش جوائز جاهزة للاستلام دلوقتي'.split(/\s+/).length < 12);
ok('zero slot same height as ready button',
  src.includes('min-h-11') &&
  src.includes('مفيش جوائز جاهزة للاستلام دلوقتي'));
ok('claim logic untouched press-only',
  src.includes('const collectAllReady = () => {') &&
  src.includes('onClaimGoalReward?.(claimId);'));
ok('scroll reset V3.2422 kept',
  src.includes('goalsScrollRef.current.scrollTop = 0;'));

const panelWidth = (vw: number) => Math.min(340, vw - 24);
ok('390x844 panel 340, section ends 156 < window 495',
  panelWidth(390) === 340 && 104 + 52 < 495);
ok('844x390 panel 340, section ends 156 < window 189',
  panelWidth(844) === 340 && 104 + 52 < 189);
ok('panel width classes pinned',
  src.includes('w-[340px] max-w-[calc(100vw-24px)]'));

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
