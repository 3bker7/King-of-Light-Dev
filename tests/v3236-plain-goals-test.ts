// V3.236 plain goals slice: daily/weekly/monthly/challenge/personal
// goal texts in short simple Arabic only. No number, reward, XP or
// level changed; progress bars and reward chips stay visible. There
// V3.238 (Ahmed): rewards collect only by pressing «استلم الجائزة»;
// completion alone pays nothing.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalPeriodKeys, DAILY_GOAL_POOL,
  xpForClaimedGoal,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

ok(GAME_VERSION === 'V3.363', `version stamped V3.292 (${GAME_VERSION})`);

const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
const goals = readFileSync('src/game/openGoals.ts', 'utf8');
const personal = readFileSync('src/game/personalGoals.ts', 'utf8');
const strings = readFileSync('src/game/strings.ts', 'utf8');

for (const s of [
  'أهداف اليوم. ساعة اللعب اختيارية.',
  'هدف الأسبوع: اجمع موارد حقيقية.',
  'أهداف الشهر بتتصفّر وتضيع آخر الشهر، ما عدا الاستثمار التراكمي المكتوب على بطاقته. الجائزة من خزينة المملكة.',
  'تحديات نادرة مخلوطة: فيها شهري بيتصفّر وتراكمي واجتماعي منتظر توثيق، وطبيعة كل هدف مكتوبة على بطاقته. الماس رصيد منحة مسجّل، مش قابل للصرف دلوقتي. تحتها أهداف مستواك وهدفك الشخصي.',
  'الجائزة عند الإكمال', 'الجائزة وصلت',
  'هدفك الشخصي',
  'اختر هدفًا يناسبك. لما يكمل اضغط «استلم الجائزة» عشان توصلك الخبرة، ولعبك الحر مفتوح دائمًا.',
  'خبرتك:', 'أجّل الهدف والعب بحرية',
]) ok(ui.includes(s), `plain goals ui: ${s}`);

for (const s of [
  'العب ساعة اليوم', 'اجمع 10 موارد', 'اجمع 100 مورد',
  'استثمر 100 ذهب في شعبك', 'شغّل مواطن جديد',
  'اجمع 2000 مورد هذا الأسبوع',
  'اجمع 35000 مورد وادخل 22 يوم',
  'اجمع 50000 مورد وادخل 18 يوم',
  'تاجر مع 250 لاعب', 'استثمر 2000 ذهب في شعبك',
  'انضم لتحالف فيه أكثر من 3 لاعبين',
  'لسه مش بيتحسب: السفارات الحالية ثنائية',
  'كل صديق يكملها له جائزة. بلا حد.',
  'اكتمل. اضغط استلم الجائزة.',
  'لسه باقي',
]) ok(goals.includes(s), `plain goal label/status: ${s}`);

for (const s of [
  'الأكل يحمي شعبك من الجوع.', 'السكن يثبّت الأسر.',
  'الآن ${current}، والهدف ${target}.',
]) ok(personal.includes(s), `plain personal goal: ${s}`);

for (const s of ['اوصل ل25 مواطن', 'امتلك 15 أرض', 'امتلك 200 ذهب'])
  ok(strings.includes(s), `plain level goal: ${s}`);

for (const s of [
  'هدف الأسبوع المفتوح', 'بلا تضخم', 'مهمات تحدي نادرة بمكافآت ماس',
  'أهداف اختيارية لا نهائية', 'محسوب من أرقام مملكتك ومسارها',
  'المكافأة بانتظار تغطية الخزينة', 'جارٍ الآن', 'لم يبدأ بعد',
  'جمع 10 موارد — أي مورد', 'تحدي الشهر:', 'تحدي التحالف:',
]) ok(!ui.includes(s) && !goals.includes(s) && !personal.includes(s),
  `old long goal text gone: ${s}`);

// Progress bar + reward chips stay in the UI for every card.
ok(ui.includes('role="progressbar"'), 'progress bar present');
ok(ui.includes('c.rewards.map'), 'reward chips present');
ok(ui.includes('r.remaining > 0'), 'remaining shown per requirement');

// Numbers / rewards / XP unchanged.
const pool = Object.fromEntries(DAILY_GOAL_POOL.map((d) => [d.id, d]));
ok(pool['play60'].target === 60 && pool['play60'].optional === true,
  'hour goal target/optional unchanged');
ok(pool['collect100'].target === 100, 'collect100 target unchanged');
ok(xpForClaimedGoal('collect-week:2026-W01') === 80, 'weekly XP unchanged');
ok(xpForClaimedGoal('collect-month35:2026-12') === 250, 'monthly35 XP unchanged');
ok(xpForClaimedGoal('collect-month50:2026-12') === 300, 'monthly50 XP unchanged');

const now = Date.UTC(2026, 11, 15, 12);
const fresh = createOpenGoalsState();
const cards = openGoalCards(fresh, 0, now, 0);
ok(cards.filter((c) => c.period === 'daily').length === 20, '20 daily cards');
ok(cards.filter((c) => c.period === 'weekly').length === 1, '1 weekly card');
ok(cards.filter((c) => c.period === 'monthly').length === 3, '3 monthly cards');
ok(cards.filter((c) => c.period === 'challenge').length === 5, '5 challenge cards');

const weekly = cards.find((c) => c.period === 'weekly')!;
ok(weekly.target === 2000, 'weekly target unchanged');
ok(weekly.rewards.some((r) => r.kind === 'coins' && r.amount === 2)
  && weekly.rewards.some((r) => r.kind === 'goldPerCitizen' && r.amount === 1),
  'weekly rewards unchanged');
ok(weekly.statusAr.startsWith('لسه باقي 2,000'),
  `incomplete status names remaining (${weekly.statusAr})`);
ok(weekly.requirements[0].remaining === 2000, 'requirement remaining real');

const monthly35 = cards.find((c) => c.id.startsWith('collect-month35'))!;
ok(monthly35.target === 35000
  && monthly35.rewards.some((r) => r.kind === 'coins' && r.amount === 5)
  && monthly35.rewards.some((r) => r.kind === 'goldPerCitizen' && r.amount === 45),
  'monthly35 target/rewards unchanged');
ok(monthly35.requirements.length === 2
  && monthly35.requirements[1].target === 22,
  'monthly35 login-days requirement unchanged');

const invite = cards.find((c) => c.id === 'invite-friend')!;
ok(invite.target === 15
  && invite.rewards.some((r) => r.kind === 'diamonds' && r.amount === 7)
  && invite.rewards.some((r) => r.kind === 'goldPerCitizen' && r.amount === 10),
  'invite target/rewards unchanged');

// Complete but unclaimed (treasury deferral): status says why.
const doneUnclaimed = openGoalCards(
  { ...fresh, weekKey: openGoalPeriodKeys(now).weekKey, collectedWeek: 2000 }, 0, now, 0,
).find((c) => c.period === 'weekly')!;
ok(doneUnclaimed.percent === 100 && !doneUnclaimed.claimed
  && doneUnclaimed.statusAr === 'اكتمل. اضغط استلم الجائزة.',
  `treasury-wait reason visible (${doneUnclaimed.statusAr})`);

// Claimed: status says the reward arrived.
const weekKey = doneUnclaimed.id.split(':')[1];
const claimed = openGoalCards(
  { ...fresh, collectedWeek: 2000, claimed: [`collect-week:${weekKey}`] },
  0, now, 0,
).find((c) => c.period === 'weekly')!;
ok(claimed.claimed && claimed.statusAr.includes('تمت المكافأة'),
  'claimed status plain');

console.log(`v3236 plain goals: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
