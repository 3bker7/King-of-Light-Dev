// V3.979 — thirst/shield + stars/level claims re-verified by
// execution: thirst is kingdom-level (daily draw
// floor(population/2) through a standing well, no per-citizen
// thirst record, citizen card labels water kingdom-level);
// the absence shield freezes family defection and caps loss
// but does not prevent deaths, disease or hunger; stars are
// a displayed rating only; a huge XP grant raises exactly
// one level, surplus is retained, no building above level 2.
// Face defects: the defection advisor shield lines promised
// a freeze / no family departure with no limit beside them,
// and the stars panel intro said stars are "earned by real
// influence" with no no-privilege declaration beside it.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { foodWaterStockView } from '../src/game/needs';
import {
  createDefectionBook, defectionAdvisorLines,
} from '../src/game/defection';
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
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
check('citizen card labels water kingdom-level',
  (card.match(/الماء \(على مستوى المملكة\)/g) ?? []).length >= 2);

// Shield face: freeze line must carry its limit beside it.
const book: any = createDefectionBook();
book.households = {
  1: { stage: 4, score: 10, reasonsAr: ['جوع'],
    readySinceMonth: 1, lastMonth: 2 },
};
book.shieldedMonths = 2;
book.pendingShieldReport = true;
const assessments: any = [{
  householdId: 1, score: 10, reasonsAr: ['جوع'],
  members: fresh.citizens.slice(0, 3),
  adults: fresh.citizens.slice(0, 1),
}];
const shieldLines = defectionAdvisorLines(book, assessments, true);
const shieldText = shieldLines.map((l) => l.textAr).join('\n');
check('shield freeze line declares deaths/disease/hunger limit',
  shieldText.includes('يجمّد الانشقاق حتى عودتك')
  && shieldText.includes('بس ما بيمنعش الوفيات والمرض والجوع'),
  shieldText);
check('shield report line declares same limit',
  shieldText.includes('فلم ترحل أسرة بالانشقاق')
  && (shieldText.match(/ما بيمنعش الوفيات والمرض والجوع/g) ?? [])
    .length >= 2,
  shieldText);
check('shield lines segments under 12 words',
  shieldLines.every((l) => segmentsUnder12(l.textAr)),
  shieldLines.map((l) => l.textAr).join(' | '));

// Stars: rating only; panel intro must not promise earning.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only, reputation separate',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس'))
  && sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('stars intro promises no earning by influence',
  !hud.includes('النجوم بتتكسب بتأثير حقيقي'));
check('stars intro declares rating with no privilege',
  hud.includes('النجوم تقييم من جوانب الحياة، بلا امتياز.'));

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

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.979',
  vmaj > 3 || (vmaj === 3 && vmin >= 979), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3979 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
