// V3.952 — stars/trust + level/XP claims verified by
// execution. Stars are a displayed rating only (no building,
// prize, price or attraction); reputation is separate. A huge
// XP grant raises exactly one level, surplus retained, and
// building unlocks stop at level 2 — declared, pinned. The
// TopBar stars chip must not promise a world effect for the
// stars themselves. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import {
  createPersonalGoalState, grantGoalXp, levelXpUnlockView,
} from '../src/game/personalGoals';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Stars face: rating only, reputation separate.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس')),
  sv.linesAr.join(' | '));
check('face declares no building/prize/price/attraction',
  ['بتفتحش مبنى', 'ولا بتدي جائزة', 'ولا بتغير سعر',
    'بتجذب ناس لوحدها']
    .every((p) => sv.linesAr.join(' ').includes(p)));
check('face declares reputation separate',
  sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
check('stars segments under 12 words',
  sv.linesAr.every((s) => words(s) < 12),
  sv.linesAr.filter((s) => words(s) >= 12).join(' | '));

// TopBar chip must not promise stars a world effect.
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
check('topbar stars chip promises no world effect',
  !top.includes('تأثيرها في العالم'));
check('topbar stars chip names calculation/trust',
  top.includes('اضغط لحسابها، والسمعة لوحدها'));

// XP execution: huge grant = one level, surplus retained.
const g1 = grantGoalXp(createPersonalGoalState(), 100000);
check('huge XP grant raises exactly one level',
  g1.levelsGained === 1 && g1.pg.level === 2,
  `gained=${g1.levelsGained} level=${g1.pg.level}`);
check('surplus XP retained above next requirement',
  g1.pg.xp > 200, `xp=${g1.pg.xp}`);
const g2 = grantGoalXp(g1.pg, 1);
check('next grant opens another level from surplus',
  g2.levelsGained === 1 && g2.pg.level === 3,
  `gained=${g2.levelsGained} level=${g2.pg.level}`);

// Unlocks stop at level 2 by execution.
check('no building unlocks above level 2',
  Object.values(THEMES).every((t: any) => t.unlockLevel <= 2));
const lv = levelXpUnlockView(fresh);
check('face declares one level per big grant',
  lv.linesAr.some((l) => l.includes('خبرة كبيرة تطلع مستوى واحدًا')));
check('face declares surplus kept',
  lv.linesAr.some((l) => l.includes('والباقي يتحفظ، مش بيضيع')));
check('face declares no building above level 2',
  lv.linesAr.some((l) => l.includes('مفيش مبنى فوق المستوى 2')));
check('level segments under 12 words',
  lv.linesAr.every((s) => words(s) < 12),
  lv.linesAr.filter((s) => words(s) >= 12).join(' | '));

check('version at least V3.952',
  Number(GAME_VERSION.replace('V3.','')) >= 952, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
