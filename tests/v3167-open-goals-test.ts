import assert from 'node:assert/strict';
import { createOpenGoalsState, employmentGoalTarget, recordOpenGoalEvent, sanitizeOpenGoalsOnHydrate, openGoalLines } from '../src/game/openGoals';
const T = Date.UTC(2026, 11, 13, 12); let n = 0;
const eq = (a: unknown, b: unknown, m: string) => { assert.equal(a, b, m); n++; };
assert.ok(openGoalLines(undefined, 0)[0].includes('20')); n++;
// login counts without forced hour; 10/30 optional tiers
let r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
eq(r.reward.silverPerCitizen, 10, 'login silver'); eq(r.reward.coins, 0, 'no forced hour coin');
r = recordOpenGoalEvent(r.goals, { playedMsToday: 1800000, employed: 0 }, T);
eq(Math.round(r.reward.coins * 100), 50, 'play10+30 fractional coins');
// collect calibrated
r = recordOpenGoalEvent(createOpenGoalsState(), { collected: 50, employed: 0 }, T);
eq(r.reward.coins, 0.5, 'collect50 coin'); eq(r.reward.silverPerCitizen, 50, 'login+collect25+50 silver');
let g = createOpenGoalsState(); for (let i = 0; i < 4; i++) { r = recordOpenGoalEvent(g, { collected: 500, employed: 0 }, T); g = r.goals; }
eq(r.reward.coins, 2, 'week coins on final chunk'); eq(r.reward.goldPerCitizen, 1, 'week gold anti-inflation');
// month needs 22 login days
 g = createOpenGoalsState(); let last = r;
let monthDiamonds = 0; let monthGold = 0; for (let d = 1; d <= 22; d++) { for (let i = 0; i < 6; i++) { last = recordOpenGoalEvent(g, { collected: 500, employed: 0 }, Date.UTC(2026, 11, d, 12)); g = last.goals; monthDiamonds += last.reward.diamonds; monthGold += last.reward.goldPerCitizen; } }
eq(monthDiamonds, 2, 'month50 diamonds at 18 login days'); assert.ok(g.claimed.some((c) => c.startsWith('collect-month50')), 'month50 claimed'); n++;
assert.ok(g.claimed.some((c) => c.startsWith('collect-month35')), 'month35 claimed at 22 login days'); n++;
assert.ok(monthGold >= 90, 'month35+50 45+45 gold'); n++;
eq(employmentGoalTarget(0), 20, 'employ min'); eq(employmentGoalTarget(40), 50, 'employ +25%');
r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 16 }, T); r = recordOpenGoalEvent(r.goals, { employed: 20 }, T);
eq(r.reward.coins, 2, 'employ coins'); eq(r.reward.goldPerCitizen, 1, 'employ gold');
// trade / alliance / market / invest / build
r = recordOpenGoalEvent(createOpenGoalsState(), { tradePlayerId: 'p0', receiptId: 'r-p0', worldSell: true, worldBuy: true, buildingsBuilt: 1, employed: 0 }, T);
eq(Math.round(r.reward.coins * 100), 80, 'trade+world sell coins');
r = recordOpenGoalEvent(createOpenGoalsState(), { allianceMembers: 4, receiptId: 'r-alliance', investGold: 2000, employed: 0 }, T);
eq(r.reward.diamonds, 4, 'alliance3+invest1 diamonds'); eq(r.reward.coins, 2.3, 'invest500+day coins');
// 15+ daily goals reachable in one rich day, no double claim
g = createOpenGoalsState();
for (let i = 0; i < 30; i++) { last = recordOpenGoalEvent(g, { actionKind: `A${i % 5}`, employed: 10 }, T); g = last.goals; }
last = recordOpenGoalEvent(g, { collected: 50, localTrade: true, tradePlayerId: 'x', receiptId: 'r-x', worldSell: true, worldBuy: true, buildingsBuilt: 1, investGold: 100, contractAction: true, playedMsToday: 1800000, employed: 11 }, T);
assert.ok(last.goals.claimed.filter((c) => c.endsWith('2026-12-13')).length >= 15, 'at least 15 daily goals claimed'); n++;
const again = recordOpenGoalEvent(last.goals, { collected: 50, employed: 11 }, T);
eq(again.reward.coins, 0, 'no double claim');
eq(sanitizeOpenGoalsOnHydrate({ collectedDay: -5 }).collectedDay, 0, 'hydrate clamp');
// anti-cheat: no receipt / replayed receipt rejected
r = recordOpenGoalEvent(createOpenGoalsState(), { tradePlayerId: 'fake', allianceMembers: 9, employed: 0 }, T);
eq(r.reward.coins, 0, 'forged trade no receipt'); eq(r.reward.diamonds, 0, 'forged alliance no receipt');
r = recordOpenGoalEvent(r.goals, { tradePlayerId: 'real', receiptId: 'rc1', employed: 0 }, T);
eq(r.reward.coins, 0.5, 'receipt trade counts');
r = recordOpenGoalEvent(r.goals, { tradePlayerId: 'other', receiptId: 'rc1', employed: 0 }, T);
eq(r.goals.tradePlayersDay.length, 1, 'replayed receipt rejected');
console.log(`v3167-open-goals ${n}/${n}`);
