// V3.1000 — guest-save/loading-percent + absence-cap/ledger
// claims re-verified by execution. Guest save is device-only
// and entry percent counts settled units only; absence
// settles locally at return capped at 90 kingdom days and
// the gold ledger is the treasury book only. Face defects:
// the auth-pending line invites guest entry without the
// device-only declaration beside it, and the ledger panel
// title «سجل الذهب» reads as all kingdom gold.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail } from '../src/components/bootMilestone';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { ABSENCE_MAX_SECONDS, absenceLimitsAr, resolveAbsenceWindow } from '../src/game/absenceClock';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { transferGold } from '../src/game/goldLedger';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Loading percent: settled units only, failed never 100.
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed entry unit never raises percent to 100',
  oneFailed.percent < 100, JSON.stringify(oneFailed));
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);

// Guest save device-only, no cloud copy.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const guestText = guest.linesAr.join('\n');
check('settings declare guest save device-only, no cloud copy',
  guestText.includes('الحفظ على هذا الجهاز فقط') &&
  guestText.includes('لا نسخة في حسابك لجهاز آخر'), guestText);

// Face defect 1: auth-pending guest invitation must declare
// device-only save beside itself.
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('auth-pending guest line declares device-only save',
  entry.includes('بنفتح حسابك… تقدر تدخل كضيف — حفظ الجهاز فقط.'));
check('no bare auth-pending guest invitation remains',
  !entry.includes('بنفتح حسابك… تقدر تدخل كضيف دلوقتي.'));

// Absence: trusted 100h settles exactly the 90-day cap.
const t0 = Date.UTC(2026, 11, 18, 12);
const win = resolveAbsenceWindow({
  lastSavedAtMs: t0,
  trustedSavedAtMs: t0,
  deviceNowMs: t0 + 100 * 3_600_000,
  trustedSample: {
    serverNowMs: t0 + 100 * 3_600_000,
    deviceNowMs: t0 + 100 * 3_600_000,
    performanceNowMs: 1,
    source: 'test',
  },
});
check('absence capped at 90 kingdom days by execution',
  win.elapsedSeconds === ABSENCE_MAX_SECONDS && win.wasCapped === true,
  JSON.stringify(win));
check('absence limits declare the 90-day cap, segments under 12 words',
  absenceLimitsAr().includes('90') &&
  absenceLimitsAr().split('\n').every((l) => words(l) < 12),
  absenceLimitsAr());

// Ledger: treasury only by execution.
const fresh: any = createFreshGameState(t0, 11, createSeededRng(11));
const base: any = {
  ...fresh, gold: 100, treasurySilver: 50, citizenWealth: 999,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 777, silver: 0 },
  peoplesBank: { ...fresh.peoplesBank, gold: 555, silver: 0 },
  ledger: [],
};
const moved = transferGold(base, {
  from: 'treasury', to: 'palace', amount: 5, kind: 'build',
  labelAr: 'بناء اختبار',
} as never);
const withNonTreasury = transferGold(moved.state as never, {
  from: 'palace', to: 'bank', amount: 10, kind: 'trade',
  labelAr: 'تحويل اختبار', logNonTreasury: true,
} as never);
const ledger = goldLedgerMovementBalanceReasonView(withNonTreasury.state as never);
check('ledger balance/totals exclude non-treasury by execution',
  ledger.treasurySilverNow === 9550 && ledger.outSilver === 500 &&
  ledger.inSilver === 0,
  `${ledger.treasurySilverNow}/${ledger.inSilver}/${ledger.outSilver}`);
check('ledger declares treasury-only, not all kingdom money',
  ledger.linesAr.join('\n').includes('مش كل فلوس المملكة.'));

// Face defect 2: ledger title must name treasury scope.
check('ledger title declares treasury scope',
  ledger.titleAr === 'سجل ذهب الخزينة — حركة ورصيد وسبب', ledger.titleAr);
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('hud ledger title declares treasury scope',
  hud.includes("gold: 'سجل ذهب الخزينة — حركة ورصيد وسبب'"));
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
check('search finds ledger by literal new title, old words kept',
  search.includes('سجل ذهب الخزينة — حركة ورصيد وسبب') &&
  search.includes('سجل الذهب'));

const vnum = (v: string) => { const m = /^V(\d+)\.(\d+)$/.exec(v); return m ? Number(m[1]) * 100000 + Number(m[2]) : 0; };
check('version stamp at least V3.1000',
  vnum(GAME_VERSION) >= vnum('V3.1000'), GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
