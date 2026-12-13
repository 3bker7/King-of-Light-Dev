import assert from 'node:assert/strict';
import { createOpenGoalsState, recordOpenGoalEvent, openGoalLines } from '../src/game/openGoals';
const T = Date.UTC(2026, 11, 13, 12); let n = 0;
const eq = (a: unknown, b: unknown, m: string) => { assert.equal(a, b, m); n++; };
// Ahmed exact: daily login + at least 1 hour play earns 1 royal coin, optional
let r = recordOpenGoalEvent(createOpenGoalsState(), { employed: 0 }, T);
eq(r.reward.coins, 0, 'login alone no hour coin, not mandatory'); eq(r.reward.diamonds, 0, 'no diamond');
r = recordOpenGoalEvent(r.goals, { playedMsToday: 3599999, employed: 0 }, T);
assert.ok(r.reward.coins < 1, 'under one hour no full coin'); n++;
r = recordOpenGoalEvent(r.goals, { playedMsToday: 3600000, employed: 0 }, T);
eq(r.reward.coins, 1, 'optional full hour = exactly 1 royal coin'); eq(r.reward.diamonds, 0, 'hour pays coin not diamond');
assert.ok(r.reward.labelsAr.some((l) => l.includes('اختياري') && l.includes('1 عملة ملكية') && l.includes('غير إجباري')), 'label optional coin'); n++;
r = recordOpenGoalEvent(r.goals, { playedMsToday: 7200000, employed: 0 }, T);
eq(r.reward.coins, 0, 'no double claim same day');
assert.ok(openGoalLines(undefined, 0).join(' ').includes('20 هدفاً')); n++;
assert.ok(openGoalLines(undefined, 0).join(' ').includes('ساعة على الأقل اختياري = 1 عملة ملكية')); n++;
console.log(`v3171-optional-hour-coin ${n}/${n}`);
