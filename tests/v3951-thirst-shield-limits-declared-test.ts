// V3.951 — food/water thirst + satisfaction/migration shield
// claims verified by execution. Thirst is kingdom-level only
// (daily draw floor(population/2) through a standing well, no
// per-citizen thirst record) — declared since V3.933, pinned.
// The absence shield caps satisfaction-shrink/defection loss
// and freezes ready monthly family exits; it does not prevent
// deaths, disease or hunger and guarantees no departure
// prevention beyond the cap — declared, pinned. No economy
// numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { foodWaterStockView } from '../src/game/needs';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segments = (lines: string[]) =>
  lines.flatMap((l) => l.split('\n'));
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
check('face declares kingdom-level thirst',
  fw.linesAr.some((l) => l.includes('العطش على مستوى المملكة كلها')),
  fw.linesAr.join(' | '));
check('face declares no per-citizen thirst record',
  fw.linesAr.some((l) =>
    l.includes('مفيش سجل عطش لكل مواطن لوحده')));
check('no face promises individual thirst',
  !fw.linesAr.some((l) => /عطشك|عطشه|عطشها/.test(l)));
check('food/water segments under 12 words',
  segments(fw.linesAr).every((s) => words(s) < 12),
  segments(fw.linesAr).filter((s) => words(s) >= 12).join(' | '));

// Migration/shield face: cap + freeze, no guarantee.
const mig = satisfactionMigrationView(fresh);
check('migration segments under 12 words',
  segments(mig.linesAr).every((s) => words(s) < 12),
  segments(mig.linesAr).filter((s) => words(s) >= 12).join(' | '));
check('no face guarantees departure prevention',
  !mig.linesAr.some((l) =>
    l.includes('محدش هيمشي') || l.includes('مفيش حد هيرحل')));

// Absence shield face: does not prevent deaths/disease/hunger.
const report: any = {
  elapsedSeconds: 3600, wasCapped: false, payrollPaid: 0,
  arrearsAdded: 0, goldEarnedByShops: 0,
  absence: {
    trusted: true, rawElapsedSeconds: 3600,
    declarationAr: 'وقت موثق.', productionSeconds: 3600,
    dailySettlements: 1, monthlySettlements: 0,
    goldDelta: 0, silverDelta: 0, dailyWagePaidSilver: 0,
    arrearsDeltaSilver: 0, privateWagePaidSilver: 0,
    privateArrearsDeltaSilver: 0,
    shieldedDefections: 3, shieldFloor: 30, shieldUntilDay: 12,
    chainTradeQty: 0, reputationDelta: 0,
  },
};
const av = absenceTimeShieldSettlementView(report);
check('shield declares deaths/disease/hunger not prevented',
  av.linesAr.some((l) =>
    l.includes('ما بيمنعش الوفيات ولا المرض ولا الجوع')),
  av.linesAr.join(' | '));
check('absence segments under 12 words',
  segments(av.linesAr).every((s) => words(s) < 12),
  segments(av.linesAr).filter((s) => words(s) >= 12).join(' | '));

// Displays preserve explicit breaks.
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('hud food/water+migration preserve breaks',
  (hud.match(/whitespace-pre-line/g) ?? []).length >= 7);
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
check('away report preserves breaks',
  away.includes('whitespace-pre-line'));

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version at least V3.951',
  vmaj > 3 || (vmaj === 3 && vmin >= 951), GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
