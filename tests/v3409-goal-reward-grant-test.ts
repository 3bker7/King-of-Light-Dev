// V3.409 — owner screenshot V0.08: claiming the daily-login goal
// (+10 silver per citizen) toasted «اتخصم من الخزينة 8 ذهب صافي
// لتمويل الجائزة». Owner: «دي مفروض منحة من اللعبة بتديها
// للمواطنين». Goal rewards are a grant from the game: treasury
// never charged, uncovered treasury never defers, citizen paid,
// manual claim and one-time payment unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.409', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const press = (st: any, claimId: string) =>
  gameReducer(st, { type: 'CLAIM_GOAL_REWARD', claimId, now: T } as never) as any;

// Empty treasury: grant still pays every citizen, treasury untouched.
const st: any = { ...fresh, toasts: [], gold: 0, treasurySilver: 0,
  openGoals: { ...fresh.openGoals, ready: ['login:2026-12-16'] } };
const wealthBefore = st.citizens.reduce(
  (n: number, c: any) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0);
const a = press(st, 'login:2026-12-16');
const wealthAfter = a.citizens.reduce(
  (n: number, c: any) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0);
check('grant pays +10 silver per citizen',
  Math.round(wealthAfter - wealthBefore) === 10 * st.citizens.length,
  `delta=${wealthAfter - wealthBefore} citizens=${st.citizens.length}`);
check('treasury gold untouched', a.gold === 0, `gold=${a.gold}`);
check('treasury silver untouched', (a.treasurySilver ?? 0) === 0);
check('claimed once', a.openGoals.claimed.includes('login:2026-12-16'));
check('toast names the grant, no deduction',
  a.toasts.some((t: any) => t.message.includes('منحة من اللعبة للمواطنين')) &&
  !a.toasts.some((t: any) => t.message.includes('اتخصم من الخزينة')),
  JSON.stringify(a.toasts.map((t: any) => t.message)));
const a2 = press(a, 'login:2026-12-16');
check('second press pays nothing again',
  a2.citizens.reduce((n: number, c: any) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0) === wealthAfter);

// Card face says grant, never deduction.
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
check('card face: grant, no treasury deduction text',
  objectives.includes('منحة من اللعبة للمواطنين — من غير خصم من الخزينة') &&
  !objectives.includes('هيخصم من الخزينة'));

let sim = a2;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never) as any;
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
