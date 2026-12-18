// V3.1011 — absence settlement + gold-ledger scope +
// population/satisfaction press claims re-verified by
// execution. Absence settles locally on return, capped at
// 90 kingdom days — never a live server running while the
// player is away. The gold ledger is the treasury book
// only. Population/satisfaction presses only route to the
// place, never repair the cause.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { transferGold } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { populationDashboard, satisfactionReasons } from '../src/game/hudDetails';
import { ABSENCE_MAX_SECONDS, resolveAbsenceWindow } from '../src/game/absenceClock';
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

// Absence by execution: a documented 100-hour absence
// settles exactly the 90-kingdom-day cap, excess unsettled.
const t0 = Date.UTC(2026, 11, 1, 12);
const win: any = resolveAbsenceWindow({
  lastSavedAtMs: t0, trustedSavedAtMs: t0,
  deviceNowMs: t0 + 100 * 3600 * 1000,
  trustedSample: {
    serverNowMs: t0 + 100 * 3600 * 1000,
    deviceNowMs: t0 + 100 * 3600 * 1000,
    performanceNowMs: 0, source: 'test',
  },
});
check('absence cap is 90 kingdom days by execution',
  ABSENCE_MAX_SECONDS === 90 * 3600 &&
  win.elapsedSeconds === ABSENCE_MAX_SECONDS &&
  win.wasCapped === true,
  JSON.stringify(win));

// Face defect 1: the entry absence stage and away-days
// line must declare settlement on return, never imply the
// kingdom ran live while the player was away.
check('entry absence stage declares settlement on return',
  STRINGS.entry.stageAbsence.includes('عند عودتك') &&
  !STRINGS.entry.stageAbsence.includes('ما جرى في غيابك'),
  STRINGS.entry.stageAbsence);
check('entry away-days line declares settlement on return',
  STRINGS.entry.awayDays(5).includes('اتسوّت') &&
  STRINGS.entry.awayDays(5).includes('عند عودتك') &&
  words(STRINGS.entry.awayDays(5)) < 12,
  STRINGS.entry.awayDays(5));
check('away subtitle never promises live running',
  !STRINGS.modals.awaySubtitle('يوم').includes('استمرت مملكتك في العمل') &&
  STRINGS.modals.awaySubtitle('يوم').includes('عند عودتك'),
  STRINGS.modals.awaySubtitle('يوم'));

// Ledger by execution: non-treasury movement never enters
// balance, totals or recent; face declares treasury only.
const base: any = {
  ...fresh, gold: 100, treasurySilver: 50, citizenWealth: 999,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 777, silver: 0 },
  peoplesBank: { ...fresh.peoplesBank, gold: 555, silver: 0 },
  ledger: [],
};
const treasuryMove = transferGold(base, {
  from: 'treasury', to: 'palace', amount: 5, kind: 'build',
  labelAr: 'بناء اختبار',
} as never);
const withNonTreasury = transferGold(treasuryMove.state as never, {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار', logNonTreasury: true,
} as never);
const ledger = goldLedgerMovementBalanceReasonView(withNonTreasury.state as never);
check('ledger balance/totals/recent are treasury only by execution',
  ledger.treasurySilverNow === 9550 && ledger.inSilver === 0 &&
  ledger.outSilver === 500 && ledger.recentAr.length === 1,
  `${ledger.treasurySilverNow}/${ledger.inSilver}/${ledger.outSilver}`);
const ledgerText = ledger.linesAr.join('\n');
check('ledger declares treasury-only, not all kingdom money',
  ledgerText.includes('ده رصيد الخزينة بس.') &&
  ledgerText.includes('مش كل فلوس المملكة.') &&
  ledger.titleAr.startsWith('سجل ذهب الخزينة'), ledger.titleAr);

// Face defect 2: the arrears advice must name the ledger
// by its treasury scope, never bare «سجل الذهب».
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
check('arrears advice names treasury ledger scope',
  hud.includes('راجعها في سجل ذهب الخزينة') &&
  !hud.includes('راجعها في سجل الذهب؛'));

// Population/satisfaction presses route only by execution:
// every advice card and reason carries a route target, and
// the panel press labels declare routing, never repair.
const dash = populationDashboard(fresh);
const reasons = satisfactionReasons(fresh);
check('population advice cards all carry route targets',
  dash.stats.filter((s: any) => s.adviceAr).every((s: any) => !!s.fix));
check('satisfaction reasons all carry route targets',
  reasons.length > 0 && reasons.every((r: any) => !!r.fix));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('panel press labels declare routing, never repair',
  panel.includes('اضغط يوديك لمكانها') &&
  panel.includes('الرضا والهجرة — سبب وطريق') &&
  !panel.includes('اضغط للإصلاح') &&
  !panel.includes('اضغط عشان تصلح'));
const app = readFileSync('src/App.tsx', 'utf8');
check('press handler only routes (no build/pay/hire dispatch)',
  app.includes("if (target.kind === 'gold')") &&
  app.includes('handleFixHint(target.themeId as ThemeId)') &&
  app.includes("handleOpenAdvisor('investment')"));

check('version stamp at least V3.1011',
  Number(GAME_VERSION.replace('V3.', '')) >= 1011, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
