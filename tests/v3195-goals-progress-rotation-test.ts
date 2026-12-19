// V3.195 (احمد): full progress bar + reward UI for every mission;
// daily goals rotate randomly (not fixed) with equal value/effort;
// anti-cheat: deterministic stored selection, no re-roll, only
// selected goals claim, progress/rewards are real recorded facts.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, dailyGoalRewardScore, dailyGoalSelection,
  DAILY_GOAL_POOL, DAILY_GOALS_PER_DAY, openGoalCards,
  recordOpenGoalEvent, validDailyGoalIds,
} from '../src/game/openGoals';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};

// Pool bigger than the daily draw; draw is 20 with anchors.
check('pool larger than daily draw', DAILY_GOAL_POOL.length > DAILY_GOALS_PER_DAY,
  String(DAILY_GOAL_POOL.length));
const sel = dailyGoalSelection('2026-12-13', 12345);
check('draw is 20 unique with login+hour anchors',
  sel.length === 20 && new Set(sel).size === 20
  && sel.includes('login') && sel.includes('play60'));
check('validDailyGoalIds accepts draw, rejects short/forged',
  validDailyGoalIds(sel) && !validDailyGoalIds(sel.slice(0, 19))
  && !validDailyGoalIds([...sel.slice(0, 19), 'free-diamonds']));

// Rotation: different days draw different sets (not fixed).
const sets = new Set<string>();
for (let d = 1; d <= 14; d++)
  sets.add(dailyGoalSelection(`2026-12-${String(d).padStart(2, '0')}`, 12345).join(','));
check('daily set rotates across days', sets.size >= 12, String(sets.size));
// Different accounts draw differently on the same day.
check('draw varies by account',
  dailyGoalSelection('2026-12-13', 111).join() !== dailyGoalSelection('2026-12-13', 999999).join());
// Deterministic: same day+account always same set (no re-roll).
check('draw deterministic, reload cannot re-roll',
  dailyGoalSelection('2026-12-13', 12345).join() === sel.join());

// Equal value/effort: total reward score balanced every day/account.
let mn = Infinity, mx = 0;
for (let a = 0; a < 10; a++) for (let d = 1; d <= 28; d++) {
  const s = dailyGoalSelection(`2026-12-${String(d).padStart(2, '0')}`, a * 99991);
  const total = s.reduce((sum, id) =>
    sum + dailyGoalRewardScore(DAILY_GOAL_POOL.find((x) => x.id === id)!), 0);
  mn = Math.min(mn, total); mx = Math.max(mx, total);
}
check('daily total value balanced 675..725 every day', mn >= 675 && mx <= 725, `${mn}..${mx}`);
// Category mix preserved (effort kinds, not 18 of one kind).
const cats = new Set(sel.map((id) => DAILY_GOAL_POOL.find((x) => x.id === id)!.category));
check('draw mixes effort categories', cats.size >= 6, [...cats].join(','));

// Anti-cheat: only selected goals claim; unselected earn nothing.
const T = Date.UTC(2026, 11, 13, 12);
let r = recordOpenGoalEvent(createOpenGoalsState(),
  { collected: 500, playedMsToday: 3600000, employed: 0 }, T);
const claimedDaily = r.goals.claimed.filter((c) => c.endsWith('2026-12-13'))
  .map((c) => c.split(':')[0]);
check('only selected daily goals claimed',
  claimedDaily.every((id) => r.goals.dailyGoalIds.includes(id)));
check('selection stored on first event', validDailyGoalIds(r.goals.dailyGoalIds));
const again = recordOpenGoalEvent(r.goals, { collected: 500, employed: 0 }, T);
check('no double claim on repeat', again.reward.coins === 0
  && again.goals.dailyGoalIds.join() === r.goals.dailyGoalIds.join());
// Next day: new draw, daily counters reset (incl. invest/trades).
const nextDay = recordOpenGoalEvent(
  { ...r.goals, dailyInvestGold: 999, dailyLocalTrades: 9, dailyContracts: 9 },
  { employed: 0 }, Date.UTC(2026, 11, 14, 12));
check('next day resets daily counters',
  nextDay.goals.dailyInvestGold === 0 && nextDay.goals.dailyLocalTrades === 0
  && nextDay.goals.dailyContracts === 0 && nextDay.goals.collectedDay === 0);

// Full progress + rewards on every card.
const g = {
  ...createOpenGoalsState(), dayKey: '2026-12-13',
  dailyGoalIds: sel, collectedDay: 30, collectedMonth: 20000,
  loginDaysMonth: Array.from({ length: 11 }, (_, i) =>
    `2026-12-${String(i + 1).padStart(2, '0')}`),
  claimed: ['login:2026-12-13'],
};
const cards = openGoalCards(g, 12, T, 1800000);
check('every card has structured reward chips',
  cards.every((c) => c.rewards.length >= 1 && c.rewardAr.length > 0));
check('every card has percent or honest null',
  cards.every((c) => c.percent === null || (c.percent >= 0 && c.percent <= 100)));
const play60 = cards.find((c) => c.id.startsWith('play60'))!;
check('hour goal real played minutes progress',
  play60.progress === 30 && play60.percent === 50 && play60.remaining === 30
  && play60.rewards[0].kind === 'coins' && play60.rewards[0].amount === 1);
const month35 = cards.find((c) => c.id.startsWith('collect-month35'))!;
check('compound monthly shows both requirement bars',
  month35.requirements.length === 2
  && month35.requirements[0].percent === 57
  && month35.requirements[1].progress === 11
  && month35.requirements[1].target === 22
  && month35.percent === 50);
const login = cards.find((c) => c.id.startsWith('login'))!;
check('claimed card full bar + reward arrived status',
  login.percent === 100 && login.statusAr.includes('مسجلة مستلمة في حفظك'));
check('daily cards are exactly the selected 20',
  cards.filter((c) => c.period === 'daily').length === 20);

// Wiring: full-width bars, reward chips, tab overall, real play clock.
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
check('objectives full progress bars with percent+remaining',
  objectives.includes('role="progressbar"') && objectives.includes('باقي')
  && objectives.includes('c.percent') && objectives.includes('h-3'));
check('objectives reward chips UI',
  objectives.includes('c.rewards.map') && objectives.includes('الجائزة'));
check('objectives passes real played minutes',
  objectives.includes('playedMsToday') && objectives.includes('realDayKey'));
check('objectives tab overall progress',
  objectives.includes('تقدم مهمات'));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
