import assert from 'node:assert/strict';
import { createOpenGoalsState, employmentGoalTarget, recordOpenGoalEvent, sanitizeOpenGoalsOnHydrate, openGoalLines, dailyGoalSelection, DAILY_GOAL_POOL } from '../src/game/openGoals';
// V3.195: daily goals rotate — expectations derive from today's
// selected set, never from a fixed list.
const selected = dailyGoalSelection('2026-12-13', 0);
const selReward = (ids: string[], kind: string) => DAILY_GOAL_POOL.filter((d) => ids.includes(d.id) && selected.includes(d.id)).reduce((sum, d) => sum + (d.rewards.find(([k]) => k === kind)?.[1] ?? 0), 0);
const T = Date.UTC(2026, 11, 13, 12); let n = 0;
const eq = (a: unknown, b: unknown, m: string) => { assert.equal(a, b, m); n++; };
assert.ok(openGoalLines(undefined, 0)[0].includes('20')); n++;
// login counts without forced hour; 10/30 optional tiers
let r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
eq(r.reward.silverPerCitizen, 10, 'login silver'); eq(r.reward.coins, 0, 'no forced hour coin');
r = recordOpenGoalEvent(r.goals, { playedMsToday: 1800000, employed: 0 }, T);
eq(Math.round(r.reward.coins * 100), Math.round(selReward(['play5','play10','play30'], 'coins') * 100), 'selected play tiers fractional coins');
// collect calibrated
r = recordOpenGoalEvent(createOpenGoalsState(), { collected: 50, employed: 0 }, T);
eq(r.reward.coins, selReward(['collect10','collect25','collect-day'], 'coins'), 'selected collect coins'); eq(r.reward.silverPerCitizen, 10 + selReward(['collect10','collect25','collect-day'], 'silverPerCitizen'), 'login+selected collect silver');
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
eq(Math.round(r.reward.coins * 100), Math.round(selReward(['trade-player-day','world-sell'], 'coins') * 100), 'selected trade+world sell coins');
r = recordOpenGoalEvent(createOpenGoalsState(), { allianceMembers: 4, receiptId: 'r-alliance', investGold: 2000, employed: 0 }, T);
eq(r.reward.diamonds, 4, 'alliance3+invest1 diamonds'); eq(r.reward.coins, 2 + selReward(['invest50','invest-day','invest250'], 'coins'), 'invest500+selected daily invest coins');
// 15+ daily goals reachable in one rich day, no double claim
g = createOpenGoalsState();
for (let i = 0; i < 30; i++) { last = recordOpenGoalEvent(g, { actionKind: `A${i % 5}`, employed: 10 }, T); g = last.goals; }
last = recordOpenGoalEvent(g, { collected: 50, localTrade: true, tradePlayerId: 'x', receiptId: 'r-x', worldSell: true, worldBuy: true, buildingsBuilt: 1, investGold: 100, contractAction: true, playedMsToday: 1800000, employed: 11 }, T);
assert.ok(last.goals.claimed.filter((c) => c.endsWith('2026-12-13')).length >= 10, 'rich day claims many selected daily goals'); n++;
assert.ok(last.goals.claimed.filter((c) => c.endsWith('2026-12-13')).every((c) => selected.includes(c.split(':')[0])), 'only selected daily goals claim'); n++;
const again = recordOpenGoalEvent(last.goals, { collected: 50, employed: 11 }, T);
eq(again.reward.coins, 0, 'no double claim');
eq(sanitizeOpenGoalsOnHydrate({ collectedDay: -5 }).collectedDay, 0, 'hydrate clamp');
// anti-cheat: no receipt / replayed receipt rejected
r = recordOpenGoalEvent(createOpenGoalsState(), { tradePlayerId: 'fake', allianceMembers: 9, employed: 0 }, T);
eq(r.reward.coins, 0, 'forged trade no receipt'); eq(r.reward.diamonds, 0, 'forged alliance no receipt');
r = recordOpenGoalEvent(r.goals, { tradePlayerId: 'real', receiptId: 'rc1', employed: 0 }, T);
eq(r.reward.coins, selReward(['trade-player-day'], 'coins'), 'receipt trade counts if selected');
r = recordOpenGoalEvent(r.goals, { tradePlayerId: 'other', receiptId: 'rc1', employed: 0 }, T);
eq(r.goals.tradePlayersDay.length, 1, 'replayed receipt rejected');
console.log(`v3167-open-goals ${n}/${n}`);
