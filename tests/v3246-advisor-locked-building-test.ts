// V3.250: the advisor must not turn a recorded food-shortage cause
// into a current build step when its root building is still locked.
// Level 1 sees the real cause + lock reason and no build action for
// orchard/palm_grove/apiary; level 2 keeps the real build deep link.
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { adviceAvailability } from '../src/game/adviceAvailability';
import { adviceAvailability as componentAdviceAvailability } from '../src/components/adviceAvailability';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

const cases = [
  { root: 'orchard', cause: 'لا الفواكه: مخزن المملكة فارغ ولا يوجد البستان في المملكة أصلًا — ابنِ واحدًا أو استورد.', name: 'البستان' },
  { root: 'palm_grove', cause: 'لا التمر: مخزن المملكة فارغ ولا يوجد بستان النخيل في المملكة أصلًا — ابنِ واحدًا أو استورد.', name: 'بستان النخيل' },
  { root: 'apiary', cause: 'لا العسل: مخزن المملكة فارغ ولا يوجد المنحل في المملكة أصلًا — ابنِ واحدًا أو استورد.', name: 'المنحل' },
] as const;

function briefingAtLevel(playerLevel: number) {
  const s = createFreshGameState();
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {
      unmetFood: 3,
      foodShortageCauses: cases.map((c) => c.cause),
      foodShortageCauseRoots: cases.map((c) => c.root),
    } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 500, citizenWealth: 0,
    population: 10, satisfaction: 85, playerLevel,
  });
}

const level1 = briefingAtLevel(1);
for (const c of cases) {
  const line = level1.lines.find((l) => l.textAr.includes(c.name));
  ok(!!line, `level 1 still names the real ${c.root} cause`);
  ok(line?.action.type === 'none', `level 1 gives no current build action for locked ${c.root}`);
  ok(!!line && line.textAr.includes('يفتح في المستوى 2'), `level 1 explains ${c.root} lock level`);
  ok(!!line && line.textAr.includes('الحل ينتظر فتح المستوى 2'), `level 1 says ${c.root} solution waits, with no invented alternative`);
  ok(!!line && !line.textAr.includes('ابنِ'), `level 1 does not tell the player to build locked ${c.root} now`);
}
ok(!level1.lines.some((l) => l.action.type === 'arm_theme' && cases.some((c) => c.root === (l.action as { themeId?: string }).themeId)),
  'level 1 has no arm_theme action for any locked food root');

const level2 = briefingAtLevel(2);
for (const c of cases) {
  const line = level2.lines.find((l) => l.textAr === c.cause);
  ok(!!line, `level 2 keeps the recorded ${c.root} cause verbatim`);
  ok(line?.action.type === 'arm_theme' && (line.action as { themeId?: string }).themeId === c.root,
    `level 2 keeps the real build action for unlocked ${c.root}`);
}

for (const c of cases) {
  const action = { type: 'arm_theme', themeId: c.root } as const;
  ok(adviceAvailability(action, 1).available === false, `unified availability locks ${c.root} at level 1`);
  ok(adviceAvailability(action, 2).available === true, `unified availability opens ${c.root} at level 2`);
  ok(componentAdviceAvailability(action, 1).lockedReasonAr === adviceAvailability(action, 1).lockedReasonAr,
    `component availability is the same unified check for ${c.root}`);
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
console.log(`v3246 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
