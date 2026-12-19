// V3.1043 — thirst/shield + stars/level re-verified by
// execution: thirst is kingdom-level (daily draw
// floor(population/2), no per-citizen thirst record) and the
// water-days figure mixes drinking with production draw and
// well output; the absence shield freezes defection only and
// does not prevent deaths, disease or hunger; stars are a
// displayed rating only with no privilege; a huge XP grant
// raises exactly one level, surplus retained, no building
// above level 2. Face defects: advisor water-days lines and
// the water-shortage toast showed the mixed figure bare, as
// if it were drinking days alone; the level-details lines in
// Objectives lost their line breaks (no whitespace-pre-line).
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { foodWaterStockView } from '../src/game/needs';
import { computeWaterDaysOfSupply } from '../src/game/people';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { starsTrustInfluenceView } from '../src/game/hudDetails';
import {
  createPersonalGoalState, grantGoalXp, levelXpUnlockView,
} from '../src/game/personalGoals';
import { THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));

// Thirst execution: kingdom-level, no per-citizen record.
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

// Water-days execution: production draw moves the figure, so
// it is not drinking days alone.
const drinkingOnly = computeWaterDaysOfSupply(
  { water: 100 } as any, [], 20);
const withFarm = computeWaterDaysOfSupply(
  { water: 100 } as any,
  [{ owner: 'player', themeId: 'farm' }] as any, 20);
check('water days mixes production draw, not drinking alone',
  drinkingOnly === 10 && withFarm < drinkingOnly,
  `drinking=${drinkingOnly} farm=${withFarm}`);
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
const bareWaterLines = advisor.match(
  /الماء يكفي \$\{[^}]+\} (?:يوم|أيام) — ابنِ بئرًا\./g) ?? [];
check('no bare advisor water-days line without its limit',
  bareWaterLines.length === 0, bareWaterLines.join(' | '));
check('advisor water-days lines declare drinking+production',
  (advisor.match(/الماء يكفي[^\n]*شرب وإنتاج معًا/g) ?? []).length >= 3);
const toast = STRINGS.toasts.waterShortageWarning(2);
check('water toast declares drinking+production beside days',
  toast.includes('شرب وإنتاج معًا'), toast);
check('water toast segments under 12 words',
  toast.split('\n').every((seg) => words(seg) < 12), toast);

// Shield: defection scope named, limit declared.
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
check('shield heading names defection shield',
  view.linesAr.some((l) => l.startsWith('درع انشقاق الغياب')),
  view.linesAr.join(' | '));
check('shield limit deaths/disease/hunger declared',
  view.linesAr.some((l) => l.includes('ما بيمنعش الوفيات')));

// Stars: rating only, no privilege.
const sv = starsTrustInfluenceView(fresh);
check('face declares stars rating only, reputation separate',
  sv.linesAr.some((l) => l.includes('النجوم نفسها تقييم معروض بس'))
  && sv.linesAr.some((l) => l.includes('السمعة منفصلة عنها')));
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('stars panel declares no privilege',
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
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const levelRender = objectives.slice(
  objectives.indexOf('levelXpUnlockView(state).linesAr.map'));
check('level details render preserves line breaks',
  levelRender.slice(0, 300).includes('whitespace-pre-line'),
  levelRender.slice(0, 200));

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.1043',
  vmaj > 3 || (vmaj === 3 && vmin >= 1043), GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31043 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
