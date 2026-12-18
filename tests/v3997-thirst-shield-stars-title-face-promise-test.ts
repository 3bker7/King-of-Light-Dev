// V3.997 — thirst/shield + stars/level claims re-verified by
// execution: thirst is kingdom-level (daily draw
// floor(population/2) through a standing well, no per-citizen
// thirst record); the absence shield freezes defection only
// and does not prevent deaths, disease or hunger; stars are
// a displayed rating only; a huge XP grant raises exactly
// one level, surplus is retained, no building above level 2.
// Face defects: the satisfaction/migration shield paragraph
// and the daily-bond return summary promised the freeze /
// no absence punishment with no limit beside them, and the
// stars panel title promised trust/influence for the stars
// themselves. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { foodWaterStockView } from '../src/game/needs';
import {
  satisfactionMigrationView, starsTrustInfluenceView,
} from '../src/game/hudDetails';
import { deriveDailyBond } from '../src/game/dailyBond';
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
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Thirst execution: kingdom-level draw, no per-citizen record.
const fw = foodWaterStockView(fresh);
check('daily water draw is floor(population/2) or zero w/o well',
  fw.dailyWaterUnits === 0 ||
  fw.dailyWaterUnits === Math.floor(fresh.population / 2),
  `draw=${fw.dailyWaterUnits} pop=${fresh.population}`);
check('no citizen carries a thirst record',
  fresh.citizens.every((c: any) => !('thirst' in c)));
check('face declares kingdom-level thirst, no individual record',
  fw.linesAr.some((l) => l.includes('العطش على مستوى المملكة كلها'))
  && fw.linesAr.some((l) =>
    l.includes('مفيش سجل عطش لكل مواطن لوحده')));

// Shield face: freeze lines must carry their limit beside them.
const mig = satisfactionMigrationView(fresh);
const migText = mig.linesAr.join('\n');
check('migration shield freeze declares deaths/disease/hunger limit',
  migText.includes('ودرع الغياب بيجمّد الدرجات والخروج')
  && migText.includes('بس ما بيمنعش الوفيات والمرض والجوع'),
  migText);
check('migration lines segments under 12 words',
  mig.linesAr.every((l) => segmentsUnder12(l)),
  mig.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
const shielded: any = {
  ...fresh, absenceShieldUntilDay: fresh.day + 5,
};
const bond = deriveDailyBond(shielded);
const bondText = bond.returnSummaryAr.join('\n');
check('return summary shield declares deaths/disease/hunger limit',
  bondText.includes('درع انشقاق الغياب قائم')
  && bondText.includes('ما بيمنعش الوفيات والمرض والجوع'),
  bondText);
check('return summary segments under 12 words',
  bond.returnSummaryAr.every((l) => segmentsUnder12(l)),
  bondText);

// Stars: rating only; panel title must not promise influence.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only, reputation separate',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس'))
  && sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('stars panel title promises no trust/influence',
  !hud.includes("stars: 'النجوم — حساب وثقة ونفوذ'"));
check('stars panel title declares rating, reputation separate',
  hud.includes("stars: 'النجوم — تقييم، والسمعة لوحدها'"));
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
check('search keys keep literal new stars title',
  search.includes('النجوم — تقييم، والسمعة لوحدها'));

// XP execution: huge grant = one level, surplus retained.
const g1 = grantGoalXp(createPersonalGoalState(), 100000);
check('huge XP grant raises exactly one level',
  g1.levelsGained === 1 && g1.pg.level === 2,
  `gained=${g1.levelsGained} level=${g1.pg.level}`);
check('surplus XP retained above next requirement',
  g1.pg.xp > 200, `xp=${g1.pg.xp}`);
check('no building unlocks above level 2',
  Object.values(THEMES).every((t: any) => t.unlockLevel <= 2));
const lv = levelXpUnlockView(fresh);
check('face declares one level, surplus kept, no building >2',
  lv.linesAr.some((l) => l.includes('خبرة كبيرة تطلع مستوى واحدًا'))
  && lv.linesAr.some((l) => l.includes('والباقي يتحفظ، مش بيضيع'))
  && lv.linesAr.some((l) => l.includes('مفيش مبنى فوق المستوى 2')));
check('level lines segments under 12 words',
  lv.linesAr.every((l) => words(l) < 12),
  lv.linesAr.filter((l) => words(l) >= 12).join(' | '));

const [maj, min] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.997',
  maj > 3 || (maj === 3 && min >= 997), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3997 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
