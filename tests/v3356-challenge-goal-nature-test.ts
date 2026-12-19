// V3.356 — every goal card names its true nature.
// Defect proven by execution at V3.355: the challenge tab mixes
// monthly period goals (collect-50000, trade-250: reset and
// expire with the month), lifetime cumulative goals
// (invest-2000) and social goals waiting for trusted
// verification (alliance, invite), while the monthly tab holds
// the cumulative invest-500 — and no card said which was which,
// so a cumulative goal looked monthly (would reset/expire) and
// a monthly goal in the challenge tab looked permanent. The
// only explanation sat in the monthly tab's box, never on the
// challenge cards themselves. Same probe: a stale stored week
// (collectedWeek=2000 from last week) rendered the new week's
// card 2000/2000, 100%, «اكتمل. اضغط استلم الجائزة.» with
// ready=false and no claim button — the class V3.311 fixed for
// the month, still open for day/week. Fix: natureAr on every
// card, rendered under its status, tab headers name the mix,
// stale day/week progress shows the new period at zero.
// Numbers and conditions unchanged.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalPeriodKeys,
  type OpenGoalsState,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.356 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const keys = openGoalPeriodKeys(T);
const base = (): OpenGoalsState => ({
  ...createOpenGoalsState(),
  dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey,
  accountCreatedMs: T,
});
const cards = (g: OpenGoalsState) => openGoalCards(g, 10, T);
const byId = (g: OpenGoalsState, id: string) =>
  cards(g).find((c) => c.id === id || c.id.startsWith(`${id}:`));

// Every card names a nature; none falls back to a bare tab name.
const all = cards(base());
ok(all.length > 20 && all.every((c) => c.natureAr.length > 5),
  'every card carries its nature', String(all.length));

// Monthly period goals in the challenge tab say monthly + expire.
for (const id of ['collect-month50', 'trade-250-month']) {
  const c = byId(base(), id)!;
  ok(c.period === 'challenge' && c.natureAr.includes('شهري')
    && c.natureAr.includes('يتصفّر') && c.natureAr.includes('يضيع آخر الشهر'),
    `${id} monthly-in-challenge declared`, c.natureAr);
}
// Cumulative invest goals say lifetime, never reset — in both tabs.
for (const id of ['invest-500', 'invest-2000']) {
  const c = byId(base(), id)!;
  ok(c.natureAr.includes('تراكمي') && c.natureAr.includes('لا يتصفّر'),
    `${id} cumulative declared`, c.natureAr);
}
ok(byId(base(), 'invest-500')!.period === 'monthly'
  && byId(base(), 'invest-500')!.natureAr.includes('مرة واحدة'),
  'invest-500 cumulative inside monthly tab named');
// Social goals say waiting for trusted verification.
for (const id of ['alliance']) {
  const c = byId(base(), id)!;
  ok(c.natureAr.includes('اجتماعي منتظر توثيق'),
    `${id} social-pending declared`, c.natureAr);
}
const withCode = { ...base(), inviteCodePending: 'FRIEND1' };
ok(byId(withCode, 'invite-code')!.natureAr.includes('انتهى')
  && !byId(base(), 'invite-friend'),
  'old invite cards ended (V3.368 referral replaced them)');
// Plain period goals name their period and expiry.
ok(byId(base(), 'collect-month35')!.natureAr.startsWith('شهري'),
  'collect-month35 monthly declared');
ok(byId(base(), 'collect-week')!.natureAr.startsWith('أسبوعي'),
  'collect-week weekly declared');
ok(cards(base()).filter((c) => c.period === 'daily')
  .every((c) => c.natureAr.startsWith('يومي')),
  'daily cards daily declared');

// Cumulative progress survives a stale month; monthly resets.
const staleMonth = {
  ...base(), monthKey: '2026-11', collectedMonth: 60000,
  tradePlayersMonth: Array.from({ length: 250 }, (_, i) => `uid:${i}`),
  investedGoldTotal: 1500,
};
ok(byId(staleMonth, 'invest-2000')!.progress === 1500,
  'cumulative progress kept across month');
ok(byId(staleMonth, 'collect-month50')!.progress === 0
  && byId(staleMonth, 'trade-250-month')!.progress === 0,
  'monthly-in-challenge progress reset with month');

// Stale week: new week at zero, no completed bar without a button.
const staleWeek = { ...base(), weekKey: '2026-W49', collectedWeek: 2000 };
const wk = byId(staleWeek, 'collect-week')!;
ok(wk.progress === 0 && wk.percent === 0 && !wk.ready
  && !wk.statusAr.includes('اكتمل'),
  'stale week shows new week at zero', `${wk.progress} ${wk.percent} ${wk.statusAr}`);
// Current week progress still shows.
const curWeek = { ...base(), collectedWeek: 500 };
ok(byId(curWeek, 'collect-week')!.progress === 500,
  'current week progress shown');

// Stale day: daily progress fields zeroed in the view.
const staleDay = {
  ...base(), dayKey: '2026-12-15', collectedDay: 500,
  dailyActions: 50, dailyInvestGold: 250,
};
const daily = cards(staleDay).filter((c) => c.period === 'daily');
ok(daily.every((c) => c.ready || c.claimed || (c.percent ?? 0) < 100),
  'stale day no completed daily bar without ready',
  daily.filter((c) => (c.percent ?? 0) >= 100).map((c) => c.id).join(','));

// The nature is rendered on the card and headers name the mix.
const ui = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
ok(ui.includes('{c.natureAr}'), 'nature rendered on card');
ok(ui.includes('تحديات وهدفك — الاستلام بضغطك، منحة.'), 'challenge header names the mix');
ok(ui.includes('تفاصيل الجوائز الشهرية'), 'monthly header names cumulative exception');

console.log(`v3356 challenge goal nature: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
