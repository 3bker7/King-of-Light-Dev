// V3.379 — royal decrees never silent. Scan of `return state` in
// gameState classified most as legitimate internal paths (market
// receipts, grants, sync), but the king's own decrees were player
// silence: proven by execution before the fix, 13 attempts returned
// identical toasts — salary first choice, locked switch, invalid
// mode, re-pick running, queue switch, pending again, cancel
// pending, minimum wage lower/equal/above-max/raise/NaN, and
// re-pressing the running tax policy. Refusal AND success were
// silent. Fix: every decree attempt answers — refusals name the
// binding reason (lock month / running system / already queued /
// floor bounds / raise-only / policy already applied) and are
// never deduped away (V3.372 lesson), successes are announced.
// No economy number changes; refusals change nothing.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.379', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';
const answered = (before: any, after: any) =>
  lastMsg(after) !== lastMsg(before) || after.toasts.length !== before.toasts.length;

// Salary: first choice announced, lock month named.
const s1 = act(fresh, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
check('salary first choice announced', lastMsg(s1).includes('اتثبت نظام الرواتب اليومي')
  && lastMsg(s1).includes(`حتى شهر ${s1.salarySystem.lockedUntilMonth + 1}`), lastMsg(s1));
check('salary first choice still locks', s1.salarySystem.choiceMade === true
  && s1.salarySystem.lockedUntilMonth === fresh.totalMonths + 3);

// Salary: locked switch refuses by name, changes nothing.
const locked = act(s1, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
check('salary locked switch refuses by name', lastMsg(locked).includes('مقفل حتى شهر'), lastMsg(locked));
check('salary locked switch changes nothing',
  locked.salarySystem.mode === 'daily' && !locked.salarySystem.pendingMode
  && locked.gold === s1.gold);

// Salary: invalid mode refuses by name.
const invalid = act(fresh, { type: 'SET_SALARY_SYSTEM', mode: 'weekly' });
check('salary invalid mode refuses by name', lastMsg(invalid).includes('مش نظام رواتب معروف'), lastMsg(invalid));
check('salary invalid mode changes nothing', invalid.salarySystem.choiceMade === false);

// Salary: first monthly choice queued and announced.
const firstMonthly = act(fresh, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
check('salary first monthly announced queued', lastMsg(firstMonthly).includes('اتسجل اختيار نظام الرواتب الشهري'), lastMsg(firstMonthly));
check('salary first monthly still pending', firstMonthly.salarySystem.pendingMode === 'monthly');

const unlocked: any = {
  ...fresh,
  salarySystem: { mode: 'daily', choiceMade: true, lockedUntilMonth: 0, pendingMode: null, pendingEffectiveMonth: 0 },
};
// Salary: re-pick running answers already running.
const repick = act(unlocked, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
check('salary re-pick running answers', lastMsg(repick).includes('شغال أصلًا'), lastMsg(repick));
// Salary: queue switch announced; same pending answers; cancel announced.
const queued = act(unlocked, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
check('salary queue switch announced', lastMsg(queued).includes('اتسجل التبديل'), lastMsg(queued));
check('salary queue switch still pending', queued.salarySystem.pendingMode === 'monthly');
const pendingAgain = act(queued, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
check('salary pending again answers', lastMsg(pendingAgain).includes('مسجل أصلًا'), lastMsg(pendingAgain));
const cancelled = act(queued, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
check('salary cancel pending announced', lastMsg(cancelled).includes('اتلغى التبديل'), lastMsg(cancelled));
check('salary cancel pending still clears', !cancelled.salarySystem.pendingMode);

// Minimum wage: lower / equal / above-max / NaN refuse by name.
const floor = fresh.minimumWageGold;
const lower = act(fresh, { type: 'SET_MINIMUM_WAGE', amount: floor - 1 });
check('min wage below decree min refuses', answered(fresh, lower)
  && lastMsg(lower).includes('أقل حد مسموح'), lastMsg(lower));
check('min wage lower changes nothing', lower.minimumWageGold === floor && lower.gold === fresh.gold);
const raised = act(fresh, { type: 'SET_MINIMUM_WAGE', amount: floor + 25 });
check('min wage raise announced', lastMsg(raised).includes(`من ${floor} ذهب إلى ${floor + 25} ذهب`), lastMsg(raised));
check('min wage raise still applies', raised.minimumWageGold === floor + 25);
const lowering = act(raised, { type: 'SET_MINIMUM_WAGE', amount: floor + 5 });
check('min wage lowering refuses raise-only', lastMsg(lowering).includes('يرفعه بس'), lastMsg(lowering));
check('min wage lowering changes nothing', lowering.minimumWageGold === floor + 25);
const equal = act(fresh, { type: 'SET_MINIMUM_WAGE', amount: floor });
check('min wage equal answers already', lastMsg(equal).includes('أصلًا'), lastMsg(equal));
const aboveMax = act(fresh, { type: 'SET_MINIMUM_WAGE', amount: 2_000_000 });
check('min wage above max refuses', lastMsg(aboveMax).includes('أكبر حد مسموح'), lastMsg(aboveMax));
check('min wage above max changes nothing', aboveMax.minimumWageGold === floor);
const nan = act(fresh, { type: 'SET_MINIMUM_WAGE', amount: NaN });
check('min wage NaN refuses', answered(fresh, nan) && nan.minimumWageGold === floor, lastMsg(nan));

// Tax: re-pressing the running policy answers; a real change still works.
const taxSame = act(fresh, {
  type: 'SET_TAX_POLICY', mode: fresh.taxPolicy.mode, percent: fresh.taxPolicy.percent,
});
check('tax same policy answers', lastMsg(taxSame).includes('مطبقة أصلًا'), lastMsg(taxSame));
check('tax same policy changes nothing',
  taxSame.taxPolicy.mode === fresh.taxPolicy.mode && taxSame.gold === fresh.gold);
const taxChange = act(fresh, { type: 'SET_TAX_POLICY', mode: 'take', percent: 10 });
check('tax real change still applies and announces',
  taxChange.taxPolicy.mode === 'take'
  && taxChange.toasts.some((t: any) => t.message.includes('تم اعتماد السياسة المالية')),
  taxChange.toasts.map((t: any) => t.message).join(' | '));

// Every repeated refusal answers again — never deduped silent.
const once = act(s1, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
const twice = act(once, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
check('repeated decree refusal answers again with a fresh toast',
  twice.toasts[twice.toasts.length - 1].id !== once.toasts[once.toasts.length - 1].id
  && lastMsg(twice).includes('مقفل حتى شهر'), lastMsg(twice));

// One-minute simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
}
check('one-minute simulation sound', sim.population > 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
