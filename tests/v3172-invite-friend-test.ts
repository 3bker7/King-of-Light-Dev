import assert from 'node:assert/strict';
import { createOpenGoalsState, recordOpenGoalEvent, inviteCodeBoxOpen, openGoalLines } from '../src/game/openGoals';
const T = Date.UTC(2026, 11, 13, 12); let n = 0;
const eq = (a: unknown, b: unknown, m: string) => { assert.equal(a, b, m); n++; };
// new account: box open first 10 hours only, then closes forever
let r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
eq(inviteCodeBoxOpen(r.goals, T + 10 * 3600000), true, 'box open at 10h');
eq(inviteCodeBoxOpen(r.goals, T + 10 * 3600000 + 1), false, 'box closed forever after 10h');
// new player code reward exact
r = recordOpenGoalEvent(r.goals, { inviteCode: 'friend1', ownPlayerId: 'me', receiptId: 'inv-1', employed: 0 }, T + 3600000);
eq(r.reward.diamonds, 3, 'code 3 diamonds'); eq(r.reward.goldFlat, 300, 'code 300 gold');
eq(r.reward.coins, 3, 'code 3 royal coins'); eq(r.reward.goldPerCitizen, 3, 'code 3 gold/citizen');
eq(inviteCodeBoxOpen(r.goals, T + 3600000), false, 'box closes after use');
// self-invite + late code rejected
let late = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
late = recordOpenGoalEvent(late.goals, { inviteCode: 'me', ownPlayerId: 'me', receiptId: 'inv-self', employed: 0 }, T + 1000);
eq(late.reward.diamonds, 0, 'self invite rejected');
late = recordOpenGoalEvent(late.goals, { inviteCode: 'friend1', ownPlayerId: 'me', receiptId: 'inv-late', employed: 0 }, T + 11 * 3600000);
eq(late.reward.diamonds, 0, 'code after 10h rejected forever');
// endless inviter: each friend 15 login days + daily hour mission = 7 diamonds + 10 gold/citizen
let g = createOpenGoalsState(); let last = r;
for (const [fid, mo] of [['f1', 11], ['f2', 0]] as const) {
  for (let d = 1; d <= 15; d++) {
    const day = `${mo === 11 ? 2026 : 2027}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    last = recordOpenGoalEvent(g, { inviteFriendId: fid, inviteFriendLoginDay: day, inviteFriendHourDone: true, receiptId: `prog-${fid}-${d}`, employed: 0 }, Date.UTC(mo === 11 ? 2026 : 2027, mo, d, 12));
    g = last.goals;
  }
  eq(last.reward.diamonds, 7, `${fid} inviter 7 diamonds`); eq(last.reward.goldPerCitizen, 10, `${fid} inviter 10 gold/citizen`);
}
// 15 logins without hour mission: no reward; forged progress without receipt: no count
g = createOpenGoalsState();
for (let d = 1; d <= 15; d++) { last = recordOpenGoalEvent(g, { inviteFriendId: 'lazy', inviteFriendLoginDay: `2026-12-${String(d).padStart(2, '0')}`, inviteFriendHourDone: false, receiptId: `lazy-${d}`, employed: 0 }, Date.UTC(2026, 11, d, 12)); g = last.goals; }
eq(last.reward.diamonds, 0, 'login without hour mission no reward');
last = recordOpenGoalEvent(g, { inviteFriendId: 'forged', inviteFriendLoginDay: '2026-12-15', inviteFriendHourDone: true, employed: 0 }, Date.UTC(2026, 11, 15, 13));
eq(last.goals.inviteFriends['forged'], undefined, 'forged progress no receipt rejected');
assert.ok(openGoalLines(undefined, 0).join(' ').includes('دعوة صديق بلا نهاية')); n++;
console.log(`v3172-invite-friend ${n}/${n}`);
