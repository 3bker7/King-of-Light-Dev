// V3.1019 — thirst/shield + stars/level claims re-verified by
// execution: thirst is kingdom-level (daily draw
// floor(population/2) through a standing well, no per-citizen
// thirst record); the absence shield freezes defection only
// and does not prevent deaths, disease or hunger; stars are
// a displayed rating only; a huge XP grant raises exactly
// one level, surplus retained, no building above level 2.
// Face defects: the absence report title promised bare
// «حماية» with no shield scope beside it; the top-bar level
// chip pointed at «المستوى التالي» with no no-building-above-2
// limit beside it; the stars trust line said trust is
// «المكتسبة في النجوم», implying stars earn it.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { foodWaterStockView } from '../src/game/needs';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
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
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));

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

// Shield face: report title must name the shield's scope, and
// the shield lines must carry the deaths/disease/hunger limit.
const view = absenceTimeShieldSettlementView({
  elapsedSeconds: 3600, wasCapped: false,
  absence: {
    trusted: true, rawElapsedSeconds: 3600, declarationAr: 'مؤكد',
    productionSeconds: 3600, dailySettlements: 1,
    monthlySettlements: 0, shieldedDefections: 0,
    shieldFloor: 0, shieldUntilDay: 0, reputationDelta: 0,
    chainTradeQty: 0,
  },
} as any);
check('absence title names defection shield, not bare protection',
  view.titleAr.includes('درع انشقاق')
  && !view.titleAr.includes('حماية'),
  view.titleAr);
check('absence title under 12 words', words(view.titleAr) < 12,
  view.titleAr);
const absenceSrc = readFileSync('src/game/absenceView.ts', 'utf8');
check('shield lines declare deaths/disease/hunger limit',
  (absenceSrc.match(/ما بيمنعش الوفيات/g) ?? []).length >= 2);

// Stars: rating only; trust line must not say stars earn trust.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only, reputation separate',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس'))
  && sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
check('stars trust line promises no earning by stars',
  !sv.linesAr.some((l) => l.includes('الثقة المكتسبة في النجوم')),
  sv.linesAr.join(' | '));
check('stars lines segments under 12 words',
  sv.linesAr.every((l) =>
    l.split('\n').every((seg) => words(seg) < 12)),
  sv.linesAr.join(' | '));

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

// Top-bar level chip must carry the no-building-above-2 limit
// beside its next-level pointer.
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
check('level chip declares no building above 2 beside next level',
  top.includes('مفيش مبنى فوق 2'));
check('level chip keeps kingdom/xp names',
  top.includes('مستوى المملكة') && top.includes('مستوى الخبرة'));

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.1019',
  vmaj > 3 || (vmaj === 3 && vmin >= 1019), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31019 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
