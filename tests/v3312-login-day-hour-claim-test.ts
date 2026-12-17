// V3.313 — login day / optional hour / claim honesty: the one
// player view derives from the same recorded state the engine
// claims on and declares the live-session login, the optional
// real-play hour, the unified goal day versus the device play
// counter, manual claim, the game grant (V3.409: never charged
// to the treasury, never deferred by it) and day-end expiry.
// A stale stored day never shows today's entry as complete.
// No numbers or goal logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  claimOpenGoalReward,
  createOpenGoalsState,
  loginDayHourView,
  openGoalCards,
  recordOpenGoalEvent,
  xpForClaimedGoal,
  type OpenGoalsState,
} from '../src/game/openGoals';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const NOW = Date.UTC(2026, 11, 15, 12); // goal day 2026-12-15
const stale: OpenGoalsState = {
  ...createOpenGoalsState(),
  dayKey: '2026-12-14', monthKey: '2026-12',
  loginDaysMonth: ['2026-12-14'],
};
const view = loginDayHourView(stale, 30 * 60000, NOW);
ok(view.dayKey === '2026-12-15' && !view.recordedToday
  && !view.loginReady && !view.loginClaimed
  && view.playedMin === 30 && view.remainingMin === 30
  && !view.hourReady && !view.hourClaimed,
  'stale day: today not recorded, hour progress derived');
const text = view.linesAr.join(' ');
ok(text.includes('«دخول المملكة اليوم» = +10 فضة لكل مواطن')
  && text.includes('مش محتاج تلعب ساعة'),
  'login reward separate, no hour needed');
ok(text.includes('بيجهز لما اللعبة تسجل جلسة حية في اليوم ده، مش بمجرد تسجيل حسابك'),
  'login is a recorded live session, not account sign-in');
ok(text.includes('«العب ساعة اليوم» اختياري تمامًا: لعبت 30/60 دقيقة وباقي 30 دقيقة = +1 عملة ملكية'),
  'optional hour progress and exact coin declared');
ok(text.includes('الدخول لوحده ما بيجيبش العملة')
  && text.includes('عدم إكمال الساعة ما بيوقفش هدف الدخول'),
  'login alone earns no coin, hour never mandatory');
ok(text.includes('الدقائق بتتحسب من لعب حقيقي واللعبة شغالة، وسرعة الزمن ما بتسرّعهاش'),
  'real play only, time speed cannot accelerate the hour');
ok(text.includes('إغلاق اللعبة أو الغياب ما بيضيفش دقائق')
  && text.includes('ما بيتحسبش كله مرة واحدة لما ترجع'),
  'absence adds no minutes and cannot be banked');
ok(text.includes('يوم الجائزة موحد لكل اللاعبين ومش لازم يبدأ مع نص ليل جهازك')
  && text.includes('عداد دقائق اللعب فبيتصفّر مع يوم جهازك'),
  'unified goal day versus device play counter declared');
ok(text.includes('الإكمال لوحده مش بيصرف')
  && text.includes('كل هدف مرة واحدة في يومه وتستلم كل واحد لوحده'),
  'manual claim, once each, claimed separately');
ok(text.includes('فضة الدخول بتتحسب على عدد سكانك وقت الاستلام وبتوصلهم فعلًا'),
  'login silver at claim-time population, really delivered');
ok(text.includes('عملة الساعة منحة من اللعبة')
  && text.includes('صرفها الحالي في البناء أو الأرض مع مبناها مقفول قبل المستوى ٢'),
  'hour coin reserve-funded, spending locked before level 2');
ok(xpForClaimedGoal('login') === 6 && xpForClaimedGoal('play60') === 10
  && text.includes('خبرة الدخول 6 وخبرة الساعة 10')
  && text.includes('لما تضغط «استلم الجائزة» بس') && text.includes('المنحة مش بتتخصم من الخزينة'),
  'XP amounts derived, paid claim only');
ok(text.includes('الجائزة منحة من اللعبة للمواطنين، من غير خصم من خزينة المملكة')
  && !text.includes('لو الخزينة مش مكفية'),
  'game grant declared, no treasury deduction or deferral');
ok(text.includes('اللي ما استلمتوش بيضيع مع نهاية يوم الجائزة')
  && text.includes('دقائق يوم لعب ما بتترحلش لليوم اللي بعده'),
  'unclaimed expires with the goal day, minutes never carry');

// Ready / claimed status is derived, not restated.
const readyView = loginDayHourView({
  ...stale, dayKey: '2026-12-15',
  loginDaysMonth: ['2026-12-14', '2026-12-15'],
  ready: ['login:2026-12-15'], claimed: ['play60:2026-12-15'],
}, 61 * 60000, NOW);
ok(readyView.recordedToday && readyView.loginReady
  && readyView.hourClaimed && readyView.remainingMin === 0,
  'recorded/ready/claimed derived from state');
ok(readyView.linesAr.join(' ').includes('عندك جائزة جاهزة دلوقتي'),
  'ready reward announced');
ok(readyView.linesAr.join(' ').includes('استلمت جائزة الساعة النهاردة خلاص'),
  'claimed hour announced');
ok(loginDayHourView(stale, -5000, NOW).playedMin === 0,
  'negative play time never counts');

// Engine truth behind the view: login readies with no hour and
// pays nothing by itself; the press pays each exactly once; an
// unpressed day expires with the goal day.
const entered = recordOpenGoalEvent(createOpenGoalsState(),
  { employed: 0, playedMsToday: 0 }, NOW);
ok(entered.reward.silverPerCitizen === 0 && entered.reward.coins === 0,
  'completion pays nothing by itself');
ok(entered.goals.ready.includes('login:2026-12-15')
  && !entered.goals.ready.includes('play60:2026-12-15'),
  'login readies alone, hour not ready at zero minutes');
const loginPaid = claimOpenGoalReward(entered.goals, 'login:2026-12-15', NOW);
ok(loginPaid.status === 'paid' && loginPaid.reward.silverPerCitizen === 10
  && loginPaid.reward.coins === 0, 'press pays exact login silver, no coin');
const loginAgain = claimOpenGoalReward(loginPaid.goals, 'login:2026-12-15', NOW);
ok(loginAgain.status === 'already' && loginAgain.reward.silverPerCitizen === 0,
  'second login press pays nothing');
const almostHour = recordOpenGoalEvent(entered.goals,
  { employed: 0, playedMsToday: 3599999 }, NOW);
ok(!almostHour.goals.ready.includes('play60:2026-12-15'),
  'under sixty minutes the hour is not ready');
const hourDone = recordOpenGoalEvent(almostHour.goals,
  { employed: 0, playedMsToday: 3600000 }, NOW);
ok(hourDone.goals.ready.includes('play60:2026-12-15')
  && hourDone.reward.coins === 0,
  'sixty real minutes ready the hour, still unpaid until press');
const hourPaid = claimOpenGoalReward(hourDone.goals, 'play60:2026-12-15', NOW);
ok(hourPaid.status === 'paid' && hourPaid.reward.coins === 1,
  'press pays exactly one royal coin');
const expired = claimOpenGoalReward(
  { ...stale, ready: ['login:2026-12-14', 'play60:2026-12-14'] },
  'play60:2026-12-14', NOW);
ok(expired.status === 'expired' && expired.reward.coins === 0,
  'unpressed hour expires with its goal day');

// A stale stored day never shows today's entry as a completed
// bar with no claim button behind it.
const staleCards = openGoalCards(stale, 0, NOW, 0);
const staleLogin = staleCards.find((c) => c.id === 'login:2026-12-15');
ok(staleLogin !== undefined && staleLogin.progress === 0
  && staleLogin.percent === 0 && !staleLogin.ready
  && staleLogin.claimIds.length === 0,
  'stale day login card shows zero, not complete');
const todayCards = openGoalCards(entered.goals, 0, NOW, 0);
const todayLogin = todayCards.find((c) => c.id === 'login:2026-12-15');
ok(todayLogin !== undefined && todayLogin.progress === 1
  && todayLogin.ready && todayLogin.claimIds.length === 1,
  'recorded today login card complete and claimable');

// The one view is what the player actually reads in the daily tab.
const objectives = readFileSync(new URL('../src/components/Objectives.tsx', import.meta.url), 'utf8');
ok(objectives.includes('loginDayHourView(state.openGoals, playedMsToday, nowMs).linesAr'),
  'daily tab reads the one view');
ok(objectives.includes('تفاصيل الدخول والساعة'),
  'card titled day/claim');
const openGoals = readFileSync(new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
ok(openGoals.includes("labelAr: 'دخول المملكة اليوم', target: 1, rewards: silver(10)")
  && openGoals.includes("labelAr: 'العب ساعة اليوم', target: 60, rewards: coins(1), optional: true"),
  'login/hour definitions unchanged in engine');

console.log(`v3312 login day hour claim: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
