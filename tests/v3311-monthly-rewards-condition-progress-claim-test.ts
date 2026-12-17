// V3.313 — monthly rewards condition / progress / claim honesty:
// the one player view derives from the same recorded state the
// engine claims on and declares the real progress sources, the
// challenge-tab monthly goals, the lifetime invest goals, manual
// claim, the game grant (V3.409: never charged to the treasury,
// never deferred by it) and month-end expiry. A stale stored
// month shows zero, never last month's completed bar. No numbers
// or goal logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  claimOpenGoalReward,
  createOpenGoalsState,
  employmentGoalTarget,
  monthlyRewardsView,
  openGoalCards,
  recordOpenGoalEvent,
  type OpenGoalsState,
} from '../src/game/openGoals';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const NOW = Date.UTC(2026, 11, 15, 12); // 2026-12-15
const loginDays = Array.from({ length: 21 }, (_, i) =>
  `2026-12-${String(i + 1).padStart(2, '0')}`).filter((d) => d !== '2026-12-15');
const base: OpenGoalsState = {
  ...createOpenGoalsState(),
  dayKey: '2026-12-15', monthKey: '2026-12',
  collectedMonth: 12345, loginDaysMonth: [...loginDays, '2026-12-15'],
  tradePlayersMonth: ['seller-a', 'seller-b'],
  investedGoldTotal: 750, employmentBaseline: 16, employmentTarget: 20,
};
const view = monthlyRewardsView(base, 14, NOW);
ok(view.monthKey === '2026-12' && view.collectedMonth === 12345
  && view.loginDays === 21 && view.tradePlayers === 2
  && view.employed === 14 && view.employmentTarget === 20
  && view.investedGoldTotal === 750, 'view derives recorded progress');
const text = view.linesAr.join(' ');
ok(text.includes('جمعت 12345/35000 مورد ودخلت 21/22 يوم = 5 عملات ملكية + 45 ذهب لكل مواطن'), '35k/22 condition and reward declared');
ok(text.includes('50000 مورد ودخلت 18 يوم = 5 عملات + 45 ذهب لكل مواطن + 2 ماس مسجّل'), '50k/18 condition and reward declared');
ok(text.includes('الهدفين منفصلين، ولو كمّلت الاتنين تستلم كل واحد لوحده'), 'both collect goals separate and stackable');
ok(text.includes('هدف الـ50000 ظاهر في تبويب التحدي لكنه شهري وبيتصفّر مع الشهر'), '50k challenge-tab but monthly declared');
ok(text.includes('الموارد اللي دخلت مخزن المملكة فعلًا أثناء اللعب'), 'collected source is real warehouse inflow');
ok(text.includes('بحد 500 مورد في النبضة الواحدة'), 'per-tick collect cap declared');
ok(text.includes('أيام الدخول أيام حقيقية مختلفة في الشهر، مش ساعات لعب'), 'login days are distinct real days');
ok(text.includes('شغال دلوقتي 14/20 مواطن في أماكن عمل حقيقية = 2 عملة ملكية + 1 ذهب لكل مواطن'), 'employment progress and reward declared');
ok(text.includes('20 على الأقل، أو زيادة ربع عدد الشغالين أول الشهر'), 'employment target rule declared');
ok(employmentGoalTarget(16) === 20 && employmentGoalTarget(40) === 50, 'employment target formula unchanged');
ok(text.includes('تجارة 250 لاعب (2/250)'), 'trade progress declared');
ok(text.includes('حسابات بائعين مختلفة اشتريت منهم في سوق اللاعبين ووصلك إيصال شراء فعلي، مش أسماء معروضة ولا مجرد عرض ولا بيع منك'), 'trade counts receipt-backed seller accounts bought from, not display names, listings or own sales');
ok(text.includes('تقدم الشهر الحالي اللي اتسجل قبل كده بالأسماء بيكمل زي ما هو لآخر الشهر من غير ما يتمسح'), 'legacy name-recorded month progress declared, not silently erased');
ok(text.includes('750/500 ذهب = 2 عملة ملكية، و2000 ذهب = 1 ماس مسجّل'), 'invest amounts declared');
ok(text.includes('مجموع تراكمي') && text.includes('مش بيتصفّر كل شهر'), 'invest is lifetime cumulative, never resets');
ok(text.includes('الإكمال لوحده مش بيصرف') && text.includes('تضغط «استلم الجائزة» بنفسك'), 'manual claim only declared');
ok(text.includes('كل هدف شهري مرة واحدة في الشهر'), 'once per month declared');
ok(text.includes('الذهب لكل مواطن بيتحسب على عدد سكانك وقت الاستلام وبيوصلهم فعلًا'), 'per-citizen gold at claim-time population declared');
ok(text.includes('العملات منحة من اللعبة باحتياطيها'), 'coin reserve declared');
ok(text.includes('الماس رصيد مسجّل مش قابل للصرف دلوقتي'), 'diamonds recorded, not spendable');
ok(text.includes('خبرة الهدف بتوصلك لما تضغط «استلم الجائزة» بس') && text.includes('المنحة مش بتتخصم من الخزينة'), 'XP only on manual grant claim declared');
ok(text.includes('الجائزة منحة من اللعبة للمواطنين، من غير خصم من خزينة المملكة'),
  'game grant with no treasury deduction declared');
ok(!text.includes('لو الخزينة مش مكفية'),
  'no uncovered-treasury deferral declared');
ok(text.includes('أهداف الشهر اللي ما استلمتهاش بتضيع مع نهاية الشهر والتقدم بيتصفّر'), 'unclaimed monthly goals expire, progress resets');
ok(text.includes('الاستثمار التراكمي بس هو اللي ما بيضيعش'), 'lifetime invest never expires');

// Ready / claimed counts are derived, not restated.
const readyView = monthlyRewardsView(
  { ...base, ready: ['collect-month35:2026-12'], claimed: ['employ:2026-12'] },
  14, NOW);
ok(readyView.readyMonthly === 1 && readyView.claimedMonthly === 1, 'ready/claimed monthly counts derived');
ok(readyView.linesAr.join(' ').includes('عندك 1 جائزة شهرية جاهزة دلوقتي'), 'ready monthly reward announced');
ok(readyView.linesAr.join(' ').includes('استلمت 1 من جوائز الشهر ده خلاص'), 'claimed monthly reward announced');

// Engine truth behind the view: completion only readies, the
// press pays once, an unpressed monthly goal expires next month,
// and the lifetime invest goal survives the month boundary.
const almost: OpenGoalsState = {
  ...base, collectedMonth: 34999,
  loginDaysMonth: loginDays, // 20 days + today on record = 21... need 22
};
const login21Prior = Array.from({ length: 22 }, (_, i) =>
  `2026-12-${String(i + 1).padStart(2, '0')}`).filter((d) => d !== '2026-12-15');
const recorded = recordOpenGoalEvent(
  { ...almost, loginDaysMonth: login21Prior },
  { collected: 1, employed: 14 }, NOW);
ok(recorded.reward.coins === 0 && recorded.reward.goldPerCitizen === 0,
  'completion pays nothing by itself');
ok(recorded.goals.ready.includes('collect-month35:2026-12'), 'completion readies the monthly goal');
const paid = claimOpenGoalReward(recorded.goals, 'collect-month35:2026-12', NOW);
ok(paid.status === 'paid' && paid.reward.coins === 5
  && paid.reward.goldPerCitizen === 45, 'press pays the exact monthly table');
const again = claimOpenGoalReward(paid.goals, 'collect-month35:2026-12', NOW);
ok(again.status === 'already' && again.reward.coins === 0, 'second press pays nothing');
const nextMonth = Date.UTC(2027, 0, 2, 12);
const expired = claimOpenGoalReward(recorded.goals, 'collect-month35:2026-12', nextMonth);
ok(expired.status === 'expired' && expired.reward.coins === 0, 'unpressed monthly goal expires with the month');
const investPaid = claimOpenGoalReward(
  { ...base, ready: ['invest-500'] }, 'invest-500', nextMonth);
ok(investPaid.status === 'paid' && investPaid.reward.coins === 2,
  'lifetime invest goal survives the month boundary');

// A stale stored month never shows last month's completed bar.
const stale: OpenGoalsState = {
  ...base, monthKey: '2026-11', collectedMonth: 60000,
  loginDaysMonth: [], tradePlayersMonth: Array.from({ length: 250 }, (_, i) => `s${i}`),
  employmentTarget: 20,
};
const staleView = monthlyRewardsView(stale, 14, NOW);
ok(staleView.collectedMonth === 0 && staleView.loginDays === 0
  && staleView.tradePlayers === 0, 'stale month view counts zero progress');
const staleCards = openGoalCards(stale, 14, NOW, 0);
const stale35 = staleCards.find((c) => c.id === 'collect-month35:2026-12');
ok(stale35 !== undefined && stale35.progress === 0 && stale35.percent === 0
  && !stale35.ready && stale35.claimIds.length === 0,
  'stale month card shows zero, not a completed bar');
const staleTrade = staleCards.find((c) => c.id === 'trade-250-month:2026-12');
ok(staleTrade !== undefined && staleTrade.progress === 0, 'stale trade progress zeroed on card');

// The one view is what the player actually reads in the monthly tab.
const objectives = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
ok(objectives.includes('monthlyRewardsView(state.openGoals, employed, nowMs).linesAr'), 'monthly tab reads the one view');
ok(objectives.includes('تفاصيل الجوائز الشهرية'), 'card titled condition/progress/claim');
const openGoals = readFileSync(new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
ok(openGoals.includes('g.collectedMonth >= 35000 && login22')
  && openGoals.includes('g.collectedMonth >= 50000 && login18')
  && openGoals.includes('g.tradePlayersMonth.length >= 250'),
  'monthly conditions unchanged in engine');

console.log(`v3311 monthly rewards condition progress claim: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
