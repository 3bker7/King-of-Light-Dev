// V3.939 — absence + ledger claims verified by execution:
// absence settlement is local at return capped at 90 kingdom days
// and the shield never prevents deaths, disease or hunger — all
// declared on the face; the gold ledger is treasury-only and no
// face promises a unified book of all kingdom money. Face defect:
// AwayReport rendered absence linesAr without whitespace-pre-line,
// swallowing explicit breaks and assembling segments past the
// under-12-words law.
import { readFileSync } from 'node:fs';
import {
  ABSENCE_MAX_SECONDS,
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import {
  absenceTimeShieldSettlementView,
  awaySummaryView,
} from '../src/game/absenceView';
import { createFreshGameState } from '../src/game/gameState';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Absence cap is exactly 90 kingdom days by execution constant.
check('absence cap is 90 kingdom days', ABSENCE_MAX_SECONDS === 90 * 3600);

// Real settlement through the engine, then its face.
const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (serverNowMs: number): TrustedTimeSample => ({
  serverNowMs, deviceNowMs: serverNowMs, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const anchored: GameState = { ...fresh, trustedSavedAt: T0 };
const saved = serializeGameState(anchored, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;
const run = simulateOfflineProgress(saved, T0 + 2 * HOUR, {
  trustedSample: sample(T0 + 2 * HOUR),
  deviceNowMs: T0 + 2 * HOUR,
  legacySimulation: false,
});
check('trusted absence settles in engine', !!run.awayReport?.absence);
const view = absenceTimeShieldSettlementView(run.awayReport!);
const text = view.linesAr.join('\n');
check('face declares local settlement, not live server',
  text.includes('بتتحسب عند عودتك') &&
  text.includes('مش شغالة وانت قافل'));
check('face declares 90-day cap not crossed here',
  text.includes('حد الغياب المعلن 90 يوم مملكة'));
check('face declares shield never prevents deaths/disease/hunger',
  text.includes('ما بيمنعش الوفيات ولا المرض ولا الجوع'));
const segments = view.linesAr.flatMap((l) => l.split('\n'));
check('every absence segment under 12 words',
  segments.every((s) => words(s) < 12),
  segments.filter((s) => words(s) >= 12).join(' | '));
check('every absence block under 12 words in full (V3.995)',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.map(words).join(','));
// V3.1278 re-pin: since V3.1107 AwayReport renders awaySummaryView
// (what happened only), not the settlement view. Its lines carry
// no explicit breaks to swallow, each is under 12 words, and each
// renders in its own block — stronger than the old pre-line pin.
const summary = awaySummaryView(run.awayReport!);
check('away summary lines carry no explicit breaks',
  summary.linesAr.every((l) => !l.includes('\n')),
  summary.linesAr.join(' | '));
check('every away summary line under 12 words',
  summary.linesAr.every((l) => words(l) < 12),
  summary.linesAr.join(' | '));
const awaySrc = readFileSync('src/components/AwayReport.tsx', 'utf8');
check('AwayReport renders each summary line in its own block',
  awaySrc.includes('{summary.linesAr.map((line) => (') &&
  awaySrc.includes(
    '<div key={line} className="text-xs tabular-nums-latin">{line}</div>'));

// Ledger: treasury-only by execution, declared, no unified promise.
const ledgerView = goldLedgerMovementBalanceReasonView({
  gold: 10, treasurySilver: 50, citizenWealth: 999,
  palaceOfPeople: { gold: 777, silver: 0 } as GameState['palaceOfPeople'],
  peoplesBank: { gold: 555, silver: 0 } as GameState['peoplesBank'],
  ledger: [], day: 5,
});
check('ledger balance is treasury only, not citizen/palace/bank',
  ledgerView.treasurySilverNow === 1050, String(ledgerView.treasurySilverNow));
const ledgerText = ledgerView.linesAr.join('\n');
check('ledger face declares treasury-only scope',
  ledgerText.includes('ده رصيد الخزينة بس') &&
  ledgerText.includes('مش كل فلوس المملكة') &&
  ledgerText.includes('حركات غير الخزينة مش محسوبة هنا'));
check('ledger lines under 12 words',
  ledgerView.linesAr.every((l) => words(l) < 12),
  ledgerView.linesAr.filter((l) => words(l) >= 12).join(' | '));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 939, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3939 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
