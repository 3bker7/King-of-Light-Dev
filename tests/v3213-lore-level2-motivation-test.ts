import {
  LORE_PART_ORDER, LORE_PART_SLIDES, loreMotivationText, lorePartsDueUpToLevel,
  loreSeenKey, nextLockedLorePart, wordCountAr,
} from '../src/game/loreChapter1';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

// Ahmed defect 2026-12-14: level 2, part 2 never showed, screen said
// story complete up to his level. Verify ALL slides + level-2 path.
ok('all slides present: 3 parts x 10 = 30',
  LORE_PART_ORDER.length === 3
  && LORE_PART_ORDER.every((p) => LORE_PART_SLIDES[p].length === 10));
ok('every slide 10-20 words, unique ids',
  LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p])
    .every((s) => wordCountAr(s.text) >= 10 && wordCountAr(s.text) <= 20)
  && new Set(LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p].map((s) => s.id))).size === 30);
ok('level2 due = part1+part2', JSON.stringify(lorePartsDueUpToLevel(2, [])) === '["ch1p1","ch1p2"]');
ok('level2 after part1 seen = part2 still due',
  JSON.stringify(lorePartsDueUpToLevel(2, ['ch1p1'])) === '["ch1p2"]');
ok('part2/monopoly seen-flags are v3 (broken-release flags ignored)',
  loreSeenKey('u', 'ch1p2').includes('lore-v3-') && loreSeenKey('u', 'ch3').includes('lore-v3-')
  && loreSeenKey('u', 'ch1p1').includes('lore-v2-'));
// Motivation: raise your level to know the full story.
ok('level1 motivation points to level2', loreMotivationText(1) === 'ارفع مستواك للمستوى 2 علشان تعرف كامل القصة');
ok('level2 motivation points to level3', loreMotivationText(2) === 'ارفع مستواك للمستوى 3 علشان تعرف كامل القصة');
ok('level3+ no locked part, no fake motivation', nextLockedLorePart(3) === null && loreMotivationText(9) === null);

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok('level read latest at check time (ref, not stale press closure)',
  entry.includes('playerLevelRef.current = playerLevel')
  && entry.includes('lorePartsUpToLevel(playerLevelRef.current)'));
ok('re-check after story before start-play (late level still due)',
  entry.includes('const stillDue = user') && entry.includes('lorePartsDueUpToLevel(playerLevelRef.current')
  && entry.indexOf('stillDue') < entry.indexOf('setAwaitStartPlay(true)'));
ok('start screen shows motivation line',
  entry.includes('entry-lore-motivation') && entry.includes('{loreMotivationText(playerLevel)}'));
ok('late level on start screen queues owed part first',
  entry.includes('newly due') && entry.includes('setAwaitStartPlay(false);'));
console.log(`v3213 ${pass}/${pass + fail}`); if (fail) process.exit(1);

// XP linked to goals by strength/size (Ahmed 2026-12-14).
import { createPersonalGoalState, grantGoalXp, personalGoalXp, xpForLevel } from '../src/game/personalGoals';
import { xpForClaimedGoal } from '../src/game/openGoals';
ok('xp curve doubles 100/200/400', xpForLevel(1) === 100 && xpForLevel(2) === 200 && xpForLevel(3) === 400);
ok('daily xp small 5-15', xpForClaimedGoal('login:2026-12-14') >= 5 && xpForClaimedGoal('login:2026-12-14') <= 15
  && xpForClaimedGoal('play60:2026-12-14') > xpForClaimedGoal('login:2026-12-14'));
ok('weekly < monthly < big monthly', xpForClaimedGoal('collect-week:2026-W50') === 80
  && xpForClaimedGoal('collect-month35:2026-12') === 250
  && xpForClaimedGoal('collect-month50:2026-12') === 300);
ok('personal xp sized by gap, capped 50-180',
  personalGoalXp({ category: 'satisfaction', labelAr: '', reasonAr: '', current: 50, target: 55 }) >= 30
  && personalGoalXp({ category: 'food', labelAr: '', reasonAr: '', current: 0, target: 100000 }) === 180
  && personalGoalXp({ category: 'housing', labelAr: '', reasonAr: '', current: 10, target: 20 })
     > personalGoalXp({ category: 'housing', labelAr: '', reasonAr: '', current: 10, target: 11 }));
const g1 = grantGoalXp(createPersonalGoalState(), 100);
ok('100 xp = level2, carry 0', g1.pg.level === 2 && g1.pg.xp === 0 && g1.levelsGained === 1);
const g2 = grantGoalXp(createPersonalGoalState(), 260);
ok('260 xp = one level only, excess banked', g2.pg.level === 2 && g2.pg.xp === 160 && g2.pg.totalXp === 260 && g2.levelsGained === 1);
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('open-goal xp only on paid claims', gs.includes('reward === recorded.reward\n        ? goals.claimed.filter'));
console.log(`v3213+xp ${pass}/${pass + fail}`); if (fail) process.exit(1);
