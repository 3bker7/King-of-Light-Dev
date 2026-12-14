import { createPersonalGoalState, grantGoalXp, landExpansionXp, xpForLevel } from '../src/game/personalGoals';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };
// Ahmed 2026-12-14: every 10 new lands +100 XP; each level doubles
// XP required; nobody gains more than one level at the same time.
ok('doubling curve', [1,2,3,4,5].map(xpForLevel).join(',') === '100,200,400,800,1600');
ok('9 new lands = 0 xp', landExpansionXp(19, 10).xp === 0);
ok('10 new lands = 100 xp, watermark rises', landExpansionXp(20, 10).xp === 100 && landExpansionXp(20, 10).watermark === 20);
ok('25 new lands = 200 xp, remainder kept', landExpansionXp(35, 10).xp === 200 && landExpansionXp(35, 10).watermark === 30);
ok('resale cannot farm: below watermark = 0', landExpansionXp(5, 30).xp === 0 && landExpansionXp(30, 30).xp === 0);
const big = grantGoalXp(createPersonalGoalState(), 100000);
ok('huge grant = exactly one level', big.levelsGained === 1 && big.pg.level === 2);
const next = grantGoalXp(big.pg, 1);
ok('banked excess pays next level on next grant, still one', next.levelsGained === 1 && next.pg.level === 3);
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('land xp wired with baseline, no retroactive flood',
  gs.includes('landsXpWatermark === undefined') && gs.includes('landExpansionXp(ownedLands'));
console.log(`v3214 ${pass}/${pass + fail}`); if (fail) process.exit(1);
