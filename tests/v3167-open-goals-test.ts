import assert from 'node:assert/strict';
import { createOpenGoalsState, employmentGoalTarget, recordOpenGoalEvent, claimOpenGoalReward, sanitizeOpenGoalsOnHydrate, openGoalLines, dailyGoalSelection, DAILY_GOAL_POOL, type OpenGoalsState, type OpenGoalEvent } from '../src/game/openGoals';
// V3.195: daily goals rotate — expectations derive from today's
// selected set, never from a fixed list.
// V3.2776 manual-claim law (احمد 2026-12-15): completion pays
// nothing by itself; it only readies the goal, and pressing
// «استلم الجائزة» pays the exact amounts below once, as a game
// grant never deducted from the treasury. Every scenario presses
// only the goals that became ready in that step, so the amounts
// asserted are the same totals the old auto-claim test pinned.
const selected = dailyGoalSelection('2026-12-13', 0);
const selReward = (ids: string[], kind: string) => DAILY_GOAL_POOL.filter((d) => ids.includes(d.id) && selected.includes(d.id)).reduce((sum, d) => sum + (d.rewards.find(([k]) => k === kind)?.[1] ?? 0), 0);
const T = Date.UTC(2026, 11, 13, 12); let n = 0;
const eq = (a: unknown, b: unknown, m: string) => { assert.equal(a, b, m); n++; };
function recordAndPress(prev: OpenGoalsState, ev: OpenGoalEvent, now: number) {
  const before = new Set(prev.ready);
  const recorded = recordOpenGoalEvent(prev, ev, now);
  // completion pays nothing — ready before press, claimed after.
  eq(recorded.reward.coins + recorded.reward.silverPerCitizen
    + recorded.reward.goldPerCitizen + recorded.reward.diamonds
    + recorded.reward.goldFlat, 0, 'completion pays nothing');
  const newly = recorded.goals.ready.filter((id) => !before.has(id));
  let goals = recorded.goals;
  const reward = { coins: 0, goldPerCitizen: 0, silverPerCitizen: 0, diamonds: 0, goldFlat: 0, labelsAr: [] as string[] };
  for (const id of newly) {
    assert.ok(goals.ready.includes(id), 'ready before press'); n++;
    const paid = claimOpenGoalReward(goals, id, now);
    eq(paid.status, 'paid', `press pays ${id}`);
    goals = paid.goals;
    reward.coins += paid.reward.coins;
    reward.goldPerCitizen += paid.reward.goldPerCitizen;
    reward.silverPerCitizen += paid.reward.silverPerCitizen;
    reward.diamonds += paid.reward.diamonds;
    reward.goldFlat += paid.reward.goldFlat;
    reward.labelsAr.push(...paid.reward.labelsAr);
    assert.ok(!goals.ready.includes(id), 'not ready after press'); n++;
  }
  return { goals, reward, newly };
}
assert.ok(openGoalLines(undefined, 0)[0].includes('20')); n++;
// login counts without forced hour; 10/30 optional tiers
let r = recordAndPress(createOpenGoalsState(), { employed: 0 }, T);
eq(r.reward.silverPerCitizen, 10, 'login silver'); eq(r.reward.coins, 0, 'no forced hour coin');
r = recordAndPress(r.goals, { playedMsToday: 1800000, employed: 0 }, T);
eq(Math.round(r.reward.coins * 100), Math.round(selReward(['play5','play10','play30'], 'coins') * 100), 'selected play tiers fractional coins');
// collect calibrated
r = recordAndPress(createOpenGoalsState(), { collected: 50, employed: 0 }, T);
eq(r.reward.coins, selReward(['collect10','collect25','collect-day'], 'coins'), 'selected collect coins'); eq(r.reward.silverPerCitizen, 10 + selReward(['collect10','collect25','collect-day'], 'silverPerCitizen'), 'login+selected collect silver');
let g = createOpenGoalsState(); for (let i = 0; i < 4; i++) { r = recordAndPress(g, { collected: 500, employed: 0 }, T); g = r.goals; }
eq(r.reward.coins, 2, 'week coins on final chunk'); eq(r.reward.goldPerCitizen, 1, 'week gold anti-inflation');
// month needs 22 login days
 g = createOpenGoalsState(); let last = r;
let monthDiamonds = 0; let monthGold = 0; for (let d = 1; d <= 22; d++) { for (let i = 0; i < 6; i++) { last = recordAndPress(g, { collected: 500, employed: 0 }, Date.UTC(2026, 11, d, 12)); g = last.goals; monthDiamonds += last.reward.diamonds; monthGold += last.reward.goldPerCitizen; } }
eq(monthDiamonds, 2, 'month50 diamonds at 18 login days'); assert.ok(g.claimed.some((c) => c.startsWith('collect-month50')), 'month50 claimed'); n++;
assert.ok(g.claimed.some((c) => c.startsWith('collect-month35')), 'month35 claimed at 22 login days'); n++;
assert.ok(monthGold >= 90, 'month35+50 45+45 gold'); n++;
eq(employmentGoalTarget(0), 20, 'employ min'); eq(employmentGoalTarget(40), 50, 'employ +25%');
r = recordAndPress(createOpenGoalsState(), { employed: 16 }, T); r = recordAndPress(r.goals, { employed: 20 }, T);
eq(r.reward.coins, 2, 'employ coins'); eq(r.reward.goldPerCitizen, 1, 'employ gold');
// trade / alliance / market / invest / build
r = recordAndPress(createOpenGoalsState(), { tradePlayerId: 'p0', receiptId: 'r-p0', worldSell: true, worldBuy: true, buildingsBuilt: 1, employed: 0 }, T);
eq(Math.round(r.reward.coins * 100), Math.round(selReward(['trade-player-day','world-sell'], 'coins') * 100), 'selected trade+world sell coins');
r = recordAndPress(r.goals, { allianceMembers: 4, receiptId: 'r-alliance', investGold: 2000, employed: 0 }, T);
eq(r.reward.diamonds, 4, 'alliance3+invest1 diamonds'); eq(r.reward.coins, 2 + selReward(['invest50','invest-day','invest250'], 'coins'), 'invest500+selected daily invest coins');
// 15+ daily goals reachable in one rich day, no double claim
g = createOpenGoalsState();
for (let i = 0; i < 30; i++) { last = recordAndPress(g, { actionKind: `A${i % 5}`, employed: 10 }, T); g = last.goals; }
last = recordAndPress(g, { collected: 50, localTrade: true, tradePlayerId: 'x', receiptId: 'r-x', worldSell: true, worldBuy: true, buildingsBuilt: 1, investGold: 100, contractAction: true, playedMsToday: 1800000, employed: 11 }, T);
assert.ok(last.goals.claimed.filter((c) => c.endsWith('2026-12-13')).length >= 10, 'rich day claims many selected daily goals'); n++;
assert.ok(last.goals.claimed.filter((c) => c.endsWith('2026-12-13')).every((c) => selected.includes(c.split(':')[0])), 'only selected daily goals claim'); n++;
const again = recordAndPress(last.goals, { collected: 50, employed: 11 }, T);
eq(again.reward.coins, 0, 'no double claim');
eq(sanitizeOpenGoalsOnHydrate({ collectedDay: -5 }).collectedDay, 0, 'hydrate clamp');
// anti-cheat: no receipt / replayed receipt rejected
r = recordAndPress(createOpenGoalsState(), { tradePlayerId: 'fake', allianceMembers: 9, employed: 0 }, T);
eq(r.reward.coins, 0, 'forged trade no receipt'); eq(r.reward.diamonds, 0, 'forged alliance no receipt');
r = recordAndPress(r.goals, { tradePlayerId: 'real', receiptId: 'rc1', employed: 0 }, T);
eq(r.reward.coins, selReward(['trade-player-day'], 'coins'), 'receipt trade counts if selected');
r = recordAndPress(r.goals, { tradePlayerId: 'other', receiptId: 'rc1', employed: 0 }, T);
eq(r.goals.tradePlayersDay.length, 1, 'replayed receipt rejected');
console.log(`v3167-open-goals ${n}/${n}`);
