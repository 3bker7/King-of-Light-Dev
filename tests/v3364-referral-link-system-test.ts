// V3.368 — referral link system replaces the invite code
// (Ahmed 2026-12-16). Exact table: inviter 10 diamonds + 3 gold
// per citizen; invitee 20 diamonds + Pharaonic pack + 500 gold
// + 3 gold per citizen. Registration automatic on first
// signed-in entry, payout manual («استلم الجائزة»), recorded
// grant funding (no treasury debit), candidate rules NOT
// published so the link stays honestly disabled. Old pending
// codes end unconverted; already-ready old rewards stay
// claimable; no new old-system progress.
import { readFileSync } from 'node:fs';
import {
  REFERRAL_DAILY_CAP, REFERRAL_INVITEE_REWARD, REFERRAL_INVITER_REWARD,
  REFERRAL_RULES_PUBLISHED, referralGrantGold, referralGrantId,
  referralLink, referralView, sanitizeReferralRef,
} from '../src/game/referral';
import { sanitizeAdminGrant } from '../src/game/adminConsole';
import {
  createOpenGoalsState, openGoalCards, recordOpenGoalEvent,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);
ok(REFERRAL_RULES_PUBLISHED === false
  && REFERRAL_DAILY_CAP === 10
  && REFERRAL_INVITER_REWARD.diamonds === 10
  && REFERRAL_INVITER_REWARD.goldPerCitizen === 3
  && REFERRAL_INVITEE_REWARD.diamonds === 20
  && REFERRAL_INVITEE_REWARD.goldFlat === 500
  && REFERRAL_INVITEE_REWARD.goldPerCitizen === 3
  && REFERRAL_INVITEE_REWARD.packageId === 'pharaonic',
  'exact Ahmed table, cap 10, gate closed until rules publish');
ok(referralLink('https://dev-elsh3b.pages.dev/', 'uid-1')
    === 'https://dev-elsh3b.pages.dev/?ref=uid-1'
  && referralGrantId('u2', 'invitee') === 'referral_u2_invitee'
  && sanitizeReferralRef(' uid_1-2 ') === 'uid_1-2'
  && sanitizeReferralRef('bad ref!') === null
  && sanitizeReferralRef('x'.repeat(129)) === null,
  'link, grant ids and ref sanitizer exact');
ok(referralGrantGold(REFERRAL_INVITER_REWARD, 17) === 51
  && referralGrantGold(REFERRAL_INVITEE_REWARD, 17) === 551
  && referralGrantGold(REFERRAL_INVITEE_REWARD, 0) === 500,
  'citizen gold computed at the press count');

// Gate closed: no link even signed in, reason stated, table shown.
const closed = referralView({
  signedIn: true, ownUid: 'uid-1', origin: 'https://x.dev',
  invitedCount: null, readyGrants: [], citizens: 10,
  goals: { ...createOpenGoalsState(), inviteCodePending: 'friend-123' },
});
ok(closed.link === null
  && closed.linesAr.some((l) => l.includes('غير مفتوح'))
  && closed.linesAr.some((l) => l.includes('10 ماس'))
  && closed.linesAr.some((l) => l.includes('30 ذهب'))
  && closed.linesAr.some((l) => l.includes('20 ماس') && l.includes('سكن الفراعنة'))
  && closed.linesAr.some((l) => l.includes('530 ذهب'))
  && closed.linesAr.some((l) => l.includes('لا خصم من الخزينة'))
  && closed.linesAr.some((l) => l.includes('لا يثبت أن الحسابين لإنسانين مختلفين'))
  && closed.linesAr.some((l) => l.includes('friend-123') && l.includes('لا يتحول')),
  'closed gate: link hidden, table/funding/limit/old-code end declared');
// Published + guest: sign-in prompt, no link. Published + signed
// in: link, invited count, ready count.
const guest = referralView({
  rulesPublished: true, signedIn: false, citizens: 10,
});
ok(guest.link === null
  && guest.linesAr.some((l) => l.includes('سجل دخولك')),
  'guest sees sign-in prompt, no link');
const open = referralView({
  rulesPublished: true, signedIn: true, ownUid: 'uid-1',
  origin: 'https://x.dev', invitedCount: 4,
  readyGrants: [{ id: 'g1', labelAr: 'جائزة إحالة', summaryAr: 'x' }],
  citizens: 10,
  goals: { ...createOpenGoalsState(), ready: ['invite-code', 'invite-friend:f1'] },
});
ok(open.link === 'https://x.dev/?ref=uid-1'
  && open.linesAr.some((l) => l.includes('عدد اللي دعوتهم وسجلوا دخولهم: 4'))
  && open.linesAr.some((l) => l.includes('1 جائزة إحالة جاهزة'))
  && open.linesAr.some((l) => l.includes('لا تُصادر')),
  'open gate: link, invited count, ready, old ready not confiscated');

// Grant shape from Firestore (no kind key) sanitizes and applies
// through the real reducer: diamonds recorded, gold lands,
// Pharaonic owned permanently, ledger gift line, once only.
const T = Date.UTC(2026, 11, 16, 12);
const inviteeGrant = sanitizeAdminGrant({
  id: 'referral_u2_invitee', targetUid: 'u2', source: 'referral',
  reward: { diamonds: 20, goldFlat: 500, goldPerCitizen: 3, packageId: 'pharaonic' },
  labelAr: 'جائزة إحالة — انضممت بدعوة صديق',
  createdAt: T, createdByEmail: 'u2@example.com', claimedAt: T,
});
ok(!!inviteeGrant && inviteeGrant.source === 'referral'
  && inviteeGrant.reward.kind === 'referral',
  'stored referral shape (no kind) sanitizes');
let s: any = createFreshGameState(T, 11, createSeededRng(11));
const citizens = s.citizens.length;
const goldBefore = s.gold;
const diamondsBefore = s.adminDiamondCredit ?? 0;
s = gameReducer(s, { type: 'APPLY_RECORDED_GRANT', grant: inviteeGrant, now: T });
ok(s.gold === goldBefore + 500 + 3 * citizens
  && (s.adminDiamondCredit ?? 0) === diamondsBefore + 20
  && s.visualSelection.ownedPackages.includes('pharaonic')
  && s.ledger.some((e: any) => e.kind === 'gift'
    && String(e.labelAr ?? e.label ?? '').includes('إحالة')),
  'invitee press pays 500+3/citizen, 20 diamonds, Pharaonic owned, ledger gift');
const goldAfter = s.gold;
s = gameReducer(s, { type: 'APPLY_RECORDED_GRANT', grant: inviteeGrant, now: T + 1 });
ok(s.gold === goldAfter, 'same grant never applies twice');

// Old system: typed code records nothing new; friend progress
// does not accumulate; ready old rewards keep their cards.
const base = { ...createOpenGoalsState(), accountCreatedMs: T };
const typed = recordOpenGoalEvent(base, {
  inviteCode: 'friend-123', ownPlayerId: 'uid-1',
  receiptId: 'invite-friend-123-uid-1',
}, T + 1000).goals;
ok(!typed.inviteCodePending && !typed.ready.includes('invite-code'),
  'typed code records nothing, never ready');
const friendEv = recordOpenGoalEvent(base, {
  inviteFriendId: 'f1', inviteFriendLoginDay: '2026-12-16',
  inviteFriendHourDone: true, receiptId: 'friend-f1-day',
}, T + 1000).goals;
ok(Object.keys(friendEv.inviteFriends).length === 0
  && !friendEv.ready.some((id) => id.startsWith('invite-friend:')),
  'no new invite-friend progress');
const cardsNone = openGoalCards(base, 0, T + 1000, 0);
ok(!cardsNone.some((c) => c.id === 'invite-code' || c.id === 'invite-friend'),
  'old cards gone when nothing ready/claimed/pending');
const cardsReady = openGoalCards(
  { ...base, ready: ['invite-code', 'invite-friend:f1'] }, 0, T + 1000, 0);
ok(cardsReady.some((c) => c.id === 'invite-code' && c.ready)
  && cardsReady.some((c) => c.id === 'invite-friend' && c.ready),
  'already-ready old rewards keep claimable cards');
const cardsPending = openGoalCards(
  { ...base, inviteCodePending: 'friend-123' }, 0, T + 1000, 0);
const pendingCard = cardsPending.find((c) => c.id === 'invite-code');
ok(!!pendingCard && !pendingCard.ready
  && pendingCard.statusAr.includes('غير متحقق')
  && pendingCard.statusAr.includes('رابط الإحالة'),
  'pending old code announced ended, not converted');

// Rules candidate: exact shapes, one-forever, first kingdom,
// daily cap, verified Google, self/invented refused by text.
const rules = readFileSync('firestore.rules', 'utf8');
ok(rules.includes("match /referralClaims/{inviteeUid}")
  && rules.includes("match /referralStats/{inviterUid}")
  && rules.includes("{'diamonds': 20, 'goldFlat': 500, 'goldPerCitizen': 3, 'packageId': 'pharaonic'}")
  && rules.includes("{'diamonds': 10, 'goldPerCitizen': 3}")
  && rules.includes('firstCloudKingdom(inviteeUid)')
  && rules.includes('after.count <= 10')
  && rules.includes("request.auth.token.firebase.sign_in_provider == 'google.com'")
  && rules.includes('request.resource.data.inviterUid != inviteeUid')
  && rules.includes('allow update, delete: if false;'),
  'candidate rules carry the exact referral law');
// Wiring: settings + challenge read the referral view, code box
// gone, auto-claim pump skips referral, registration runs before
// the proof cloud upload in bootstrap.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const netAdmin = readFileSync('src/net/adminConsole.ts', 'utf8');
ok(modals.includes('referralView({')
  && modals.includes('استلم الجائزة')
  && !modals.includes('كود دعوة صديق')
  && !modals.includes('onRedeemInviteCode')
  && objectives.includes('referralView({')
  && netAdmin.includes("d.data?.source === 'referral'")
  && app.indexOf('registerPendingReferral(worldUser, workingState)')
    < app.indexOf('uploadCloudSave(worldUser.uid, workingState)')
  && app.includes('captureReferralRefFromUrl()'),
  'settings/challenge/manual-press/auto-claim-exclusion/bootstrap order wired');

// One minute of real ticks stays consistent.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks population === citizens');

console.log(`v3364-referral-link-system ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
