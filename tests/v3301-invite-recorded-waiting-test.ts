// V3.301 — invite honesty: what is merely recorded (typed code,
// recorded friends) versus what waits for a trusted verification /
// link that does not exist yet. No numbers changed, no proof invented.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, inviteCodeStatusAr, inviteRecordedView,
  openGoalCards, openGoalLines,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(GAME_VERSION === 'V3.318', `version stamped V3.301 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const fresh = () => {
  const s = createFreshGameState(T, 11, createSeededRng(11));
  return {
    ...s, gold: 100000, treasurySilver: 0,
    openGoals: { ...createOpenGoalsState(), accountCreatedMs: T },
  };
};
const redeem = (s: ReturnType<typeof fresh>, code: string, now = T + 1000) =>
  gameReducer(s, {
    type: 'RECORD_OPEN_GOAL_EVENT', now,
    event: { inviteCode: code, ownPlayerId: 'me-player', receiptId: `invite-${code}-me` },
  });

// Nothing recorded: friend progress honestly does not count itself.
const empty = inviteRecordedView(fresh().openGoals, T + 1000);
ok(empty.pendingCode === null && empty.recordedFriends === 0, 'empty view records nothing');
ok(empty.friendStatusAr.includes('مفيش ربط موثوق')
  && empty.friendStatusAr.includes('مش بيتحسب تلقائيًا'),
  'friend progress says no trusted link yet');
const emptyCard = openGoalCards(fresh().openGoals, 0, T + 1000, 0)
  .find((c) => c.id === 'invite-friend');
ok(!!emptyCard && emptyCard.statusAr.includes('مش بيتحسب تلقائيًا')
  && !emptyCard.ready && emptyCard.claimIds.length === 0,
  'friend card shows waiting, no claim');

// Typed code: recorded with its value and day, waiting, correctable
// inside the window, no promised date, reward never ready.
let s = redeem(fresh(), 'friend-123');
const view = inviteRecordedView(s.openGoals, T + 2000);
ok(view.pendingCode === 'friend-123' && view.canCorrect, 'pending code recorded, correctable');
ok(view.pendingStatusAr.includes('«friend-123»')
  && view.pendingStatusAr.includes('2026-12-15')
  && view.pendingStatusAr.includes('مستني تحقق صاحب الكود')
  && view.pendingStatusAr.includes('لسه مش موجود')
  && view.pendingStatusAr.includes('مفيش معاد مضمون')
  && view.pendingStatusAr.includes('تقدر تصححه في أول 10 ساعات'),
  'pending status names code, day, waiting, no promised date');
ok(inviteCodeStatusAr(s.openGoals, T + 2000) === view.pendingStatusAr,
  'settings status is the same one view');
const card = openGoalCards(s.openGoals, 0, T + 2000, 0).find((c) => c.id === 'invite-code');
ok(card?.statusAr === view.pendingStatusAr && !card.ready && card.claimIds.length === 0,
  'goal card shows the same pending view, no claim button');
ok(card?.rewards.map((r) => `${r.kind}:${r.amount}`).join(',') ===
  'diamonds:3,goldFlat:300,coins:3,goldPerCitizen:3', 'exact invite reward unchanged');
ok(openGoalLines(s.openGoals, 0).join('\n').includes('الكود المسجل عندك «friend-123»'),
  'goal lines name the recorded code');
const diamonds = s.adminDiamondCredit ?? 0;
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 3000 });
ok(!s.openGoals!.claimed.includes('invite-code')
  && (s.adminDiamondCredit ?? 0) === diamonds, 'claim press pays nothing while waiting');

// After the window the record stays, correction honestly closed.
const late = inviteRecordedView(s.openGoals, T + 10 * 3600000 + 1);
ok(late.pendingCode === 'friend-123' && !late.canCorrect
  && late.pendingStatusAr.includes('مدة تصحيحه خلصت'),
  'late view keeps record, correction closed');

// Recorded friend days are a record, not proof of the friend.
const withFriend = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  inviteFriends: {
    'friend-9': {
      loginDays: ['2026-12-01', '2026-12-02', '2026-12-03'],
      hourDays: ['2026-12-01', '2026-12-02'],
    },
  },
};
const fv = inviteRecordedView(withFriend, T + 1000);
ok(fv.recordedFriends === 1 && fv.bestFriendDays === 2, 'recorded friend best is login+hour days');
ok(fv.friendStatusAr.includes('المسجل عندك 1 صديق')
  && fv.friendStatusAr.includes('تسجيل مش إثبات'),
  'recorded friend named as record, not proof');

// Settings: own number explained honestly for account and guest.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok(modals.includes('رقمك للدعوة'), 'settings labels own invite number');
ok(modals.includes('رقم حسابك اللي تبعته لصديقك')
  && modals.includes('إرساله مش بيضمن جائزة دلوقتي'),
  'account number carries no reward promise');
ok(modals.includes('رقم محلي على الجهاز ده بس، مش رقم حساب'),
  'guest number named local, not an account');
ok(modals.includes('مستنية ربطًا موثوقًا يثبت دخوله وساعته'),
  'settings friend reward waits for trusted link');
ok(!modals.includes('كل صديق يكمل 15 يومًا يكسبك'),
  'no unqualified friend-earns claim left in settings');

console.log(`v3301-invite-recorded-waiting ${pass}/${pass + fail}`);
if (fail) process.exit(1);
