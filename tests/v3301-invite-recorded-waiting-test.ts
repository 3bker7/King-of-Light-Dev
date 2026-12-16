// V3.368 — old invite records are history only: pending codes and
// recorded friends never convert, settings shows the referral
// link surface instead of the old own-code box, and no surface
// promises the old 15-day friend reward as earnable.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalLines,
} from '../src/game/openGoals';
import { referralView } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const base = { ...createOpenGoalsState(), accountCreatedMs: T };
ok(!openGoalCards(base, 0, T, 0)
    .some((c) => c.id === 'invite-code' || c.id === 'invite-friend'),
  'fresh goals: no old invite cards');
ok(openGoalLines(base, 0).join('\n').includes('الإحالة برابط دعوة من الإعدادات'),
  'goal lines name the referral link, not the code');

const pending = { ...base, inviteCodePending: 'friend-123' };
const card = openGoalCards(pending, 0, T + 1000, 0)
  .find((c) => c.id === 'invite-code');
ok(!!card && !card.ready && card.claimIds.length === 0
  && card.statusAr.includes('«friend-123»')
  && card.statusAr.includes('ما اتحققش أبدًا')
  && card.statusAr.includes('من غير تحويل'),
  'pending old code announced ended, unconverted, no claim');
ok(openGoalLines(pending, 0).join('\n').includes('«friend-123»'),
  'goal lines name the ended pending code');

const readyFriend = { ...base, ready: ['invite-friend:f1'] };
const friendCard = openGoalCards(readyFriend, 0, T + 1000, 0)
  .find((c) => c.id === 'invite-friend');
ok(!!friendCard && friendCard.ready && friendCard.claimIds.length === 1
  && friendCard.natureAr.includes('انتهى'),
  'ready old friend reward stays claimable, system declared ended');

// Referral surface: guest prompt, closed-gate honesty, exact table.
const guest = referralView({ rulesPublished: true, signedIn: false, citizens: 10, goals: base });
ok(guest.link === null
  && guest.linesAr.some((l) => l.includes('سجل دخولك')),
  'guest sees sign-in prompt, no link');
const signed = referralView({
  signedIn: true, ownUid: 'uid-1', origin: 'https://x.dev',
  invitedCount: null, readyGrants: [], citizens: 10, goals: pending,
});
ok(signed.link === null
  && signed.linesAr.some((l) => l.includes('لسه مش مفتوح'))
  && signed.linesAr.some((l) => l.includes('10 ماس'))
  && signed.linesAr.some((l) => l.includes('20 ماس') && l.includes('سكن الفراعنة'))
  && signed.linesAr.some((l) => l.includes('friend-123')),
  'closed gate: link hidden, table + old-code end declared');

const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok(modals.includes('referralView({')
  && !modals.includes('رقمك للدعوة')
  && !modals.includes('كل صديق يكمل 15 يومًا يكسبك'),
  'settings shows referral, old own-code/15-day promises gone');

console.log(`v3301-invite-recorded-waiting ${pass}/${pass + fail}`);
if (fail) process.exit(1);
