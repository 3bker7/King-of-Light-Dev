// V3.220 — Ahmed phone screenshots 2026-12-14: HUD said Level 1 and
// story said «ارفع مستواك للمستوى 2» while he is level 2. Cause:
// two level sources — kingdom state.level (2) vs new goal-XP level
// (reset to 1). One level now: effective = max of both, everywhere
// (HUD, story gate, objectives, level-2 building gating via sync).
// Run: bun tests/v3220-level-source-test.ts
import { readFileSync } from 'node:fs';
import {
  effectivePlayerLevel, grantGoalXp, createPersonalGoalState,
} from '../src/game/personalGoals';
import { lorePartsUpToLevel, loreMotivationText } from '../src/game/loreChapter1';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

// Ahmed's exact case: kingdom 2, XP track 1 -> level 2 everywhere.
ok('kingdom2 + xp1 = 2 (Ahmed)', effectivePlayerLevel(2, 1) === 2);
ok('kingdom1 + xp3 = 3', effectivePlayerLevel(1, 3) === 3);
ok('new player = 1', effectivePlayerLevel(1, 1) === 1);
ok('garbage floors to 1', effectivePlayerLevel(NaN, 0) === 1);
ok('story at Ahmed level includes part2', lorePartsUpToLevel(effectivePlayerLevel(2, 1)).includes('ch1p2'));
ok('motivation at level2 points to 3 not 2',
  (loreMotivationText(2) ?? '').includes('3') && !(loreMotivationText(2) ?? '').includes('للمستوى 2'));
// XP grant never re-earns a held level: floor 2, small gain stays 2,
// denominator is xpForLevel(2)=200.
const g1 = grantGoalXp(createPersonalGoalState(), 50, 2);
ok('grant with floor2 stays level2 no fake level-up', g1.pg.level === 2 && g1.levelsGained === 0 && g1.pg.xp === 50);
const g2 = grantGoalXp(g1.pg, 150, 2);
ok('200xp at level2 -> level3 once', g2.pg.level === 3 && g2.levelsGained === 1);
// Source wiring: HUD, entry gate, objectives read the one source;
// hydrate + grants sync state.level so level-2 buildings open.
const app = readFileSync('src/App.tsx', 'utf8');
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('entry gate uses effective level', app.includes('playerLevel={effectivePlayerLevel(state.level'));
ok('HUD uses effective level', top.includes('const playerLevel = effectivePlayerLevel(state.level'));
ok('objectives use effective level', obj.includes('const effLevel = effectivePlayerLevel(state.level'));
ok('hydrate: pg level>=2 opens kingdom level2', gs.includes('savedPgLevel >= 2 ? 2 : 1'));
ok('hydrate: kingdom2 raises pg level', gs.includes('level: Math.max(pg.level, safeLevel)'));
ok('grants sync state.level up (buildings open)',
  (gs.match(/granted\.pg\.level >= 2 \? 2/g) ?? []).length >= 2
  && gs.includes('xpGranted.pg.level >= 2 ? 2'));
ok('no HUD/entry reads pg.level alone',
  !app.includes('Math.floor(state.personalGoal?.level') && !top.includes('Math.floor(state.personalGoal?.level'));
console.log(`\nv3220: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
