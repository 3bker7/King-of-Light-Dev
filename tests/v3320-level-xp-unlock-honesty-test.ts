// V3.320 — level / XP / unlock honesty: one view declares the one
// effective level, the doubling XP curve with one level per grant
// and banked excess, paid-claim-only XP sources, land-expansion XP
// with its watermark, the two routes to level 2 and what it opens,
// and the limit that main objectives and building unlocks stop at
// level 2 while XP levels continue. No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { THEMES } from '../src/game/constants';
import {
  createPersonalGoalState, grantGoalXp, landExpansionXp,
  levelXpUnlockView, personalGoalXp, xpForLevel,
} from '../src/game/personalGoals';
import { xpForClaimedGoal } from '../src/game/openGoals';
import type { GameState } from '../src/game/types';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

const fresh = createFreshGameState();
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.320 (${GAME_VERSION})`);

// Fresh kingdom: level 1, 0/100 XP, main objectives level 1.
const freshView = levelXpUnlockView(fresh);
ok(freshView.level === 1, `fresh level 1 (got ${freshView.level})`);
ok(freshView.xp === 0 && freshView.xpNeeded === 100 && freshView.xpRemaining === 100,
  'fresh XP 0/100, 100 remaining');
ok(freshView.mainObjectiveLevel === 1, 'fresh main objectives level 1');
ok(freshView.linesAr.some((l) => l.includes('الأعلى بين مستوى المملكة')),
  'one effective level declared');
ok(freshView.linesAr.some((l) => l.includes('المطلوب بيضاعف كل مستوى: 100 ثم 200 ثم 400')),
  'doubling curve declared');
ok(freshView.linesAr.some((l) => l.includes('لما تضغط «استلم الجائزة» بس، مش من الإكمال لوحده') && l.includes('من غير خصم من الخزينة')),
  'paid-claim-only XP declared');
ok(freshView.linesAr.some((l) => l.includes('مفيش خبرة بأثر رجعي')),
  'land baseline no-retroactive declared');

// The declared curve and sources are the engine's real numbers.
ok(xpForLevel(1) === 100 && xpForLevel(2) === 200 && xpForLevel(3) === 400,
  'engine curve 100/200/400');
ok(xpForClaimedGoal('collect-week') === 80, 'weekly XP 80');
ok(xpForClaimedGoal('collect-month35') === 250
  && xpForClaimedGoal('collect-month50') === 300, 'monthly XP 250/300');
const dailyXp = xpForClaimedGoal('login');
ok(dailyXp >= 5 && dailyXp <= 15, `daily-class XP in 5..15 (got ${dailyXp})`);
const personalXp = personalGoalXp({
  category: 'satisfaction', labelAr: '', reasonAr: '', current: 50, target: 55,
});
ok(personalXp >= 50 && personalXp <= 180, `personal XP in 50..180 (got ${personalXp})`);

// One level per grant; excess banks and pays on the next grant.
const big = grantGoalXp(createPersonalGoalState(), 100000);
ok(big.levelsGained === 1 && big.pg.level === 2, 'huge grant = one level only');
const next = grantGoalXp(big.pg, 1);
ok(next.levelsGained === 1 && next.pg.level === 3, 'banked excess pays next grant');

// Land XP: 100 per 10 new lands beyond the watermark, no refarm.
ok(landExpansionXp(25, 10).xp === 100, '15 new lands = one 100-XP block');
ok(landExpansionXp(10, 20).xp === 0, 'sell/rebuy below watermark earns nothing');

// Level ahead of main objectives: XP level 3, objectives stay 2,
// building unlocks stop at 2, chapter 3 declared as the continuation.
const ahead = {
  ...fresh,
  level: 2,
  personalGoal: { ...createPersonalGoalState(), level: 3, xp: 450, totalXp: 750 },
} as unknown as GameState;
const aheadView = levelXpUnlockView(ahead);
ok(aheadView.level === 3, 'effective level follows XP track');
ok(aheadView.mainObjectiveLevel === 2, 'main objectives capped at 2');
ok(aheadView.xpNeeded === 400 && aheadView.xpRemaining === 0,
  'banked excess above requirement shown honestly');
ok(aheadView.level2Buildings
  === Object.values(THEMES).filter((t) => t.unlockLevel === 2).length,
  'level-2 building count read from THEMES');
ok(Object.values(THEMES).every((t) => t.unlockLevel === 1 || t.unlockLevel === 2),
  'no building unlocks above level 2');
ok(aheadView.linesAr.some((l) => l.includes('أهداف المستوى الرئيسية منفذة للمستويين 1 و2 بس')),
  'main-objective cap declared');
ok(aheadView.linesAr.some((l) => l.includes('الفصل الثالث من القصة بيفتح عند المستوى 3')),
  'chapter 3 at level 3 declared');
ok(aheadView.linesAr.some((l) => l.includes('منحة 500 من كل مادة خام')),
  'level-2 materials grant declared');
ok(aheadView.linesAr.some((l) => l.includes('ما بتخلقش ذهب ولا موارد')),
  'XP creates no money/resources, declared');

// Kingdom track ahead of XP track: still one number.
const kingdomAhead = {
  ...fresh,
  level: 2,
  personalGoal: { ...createPersonalGoalState(), level: 1, xp: 0, totalXp: 0 },
} as unknown as GameState;
const kingdomView = levelXpUnlockView(kingdomAhead);
ok(kingdomView.level === 2 && kingdomView.xpNeeded === 200,
  'kingdom level 2 needs 200 XP to reach 3');

// Panel wiring: title and lines come from the one view.
const panel = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(panel.includes('تفاصيل المستوى'), 'panel title names XP/goal/unlock');
ok(panel.includes('levelXpUnlockView(state)'), 'panel reads the one view');
ok(panel.includes('levelXpUnlockView(state).linesAr.map'), 'panel renders the view lines');

console.log(`v3320-level-xp-unlock-honesty ${n - failed}/${n}`);
if (failed > 0) process.exit(1);
