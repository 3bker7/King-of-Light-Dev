// V3.1046 — entry percent / guest save / absence cap / gold
// ledger scope / advice press, verified by execution. Failed
// entry unit never raises percent to 100; guest save is
// device-only, no cloud copy; absence settles capped at 90
// kingdom days. Gold ledger is treasury gold only; advice
// press only routes, never repairs. Proven face defects
// fixed: market/shared-world/dev-news faces named technical
// «الوضع المحلي»/«اللعب المحلي»/«تعمل محليًا» on the player
// face; now plain device wording. Wording only.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail }
  from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { ABSENCE_MAX_SECONDS, resolveAbsenceWindow }
  from '../src/game/absenceClock';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
check('failed entry unit never raises percent to 100',
  entryProgressDetail(all, [BOOT_UNITS[0].id]).percent < 100);
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);

const guest = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: BOOT_UNITS.length, failedUnits: 1,
  timedOutUnits: 0, pendingUnits: 0, percent: 92,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('guest face declares save on this device only',
  guest.linesAr.some((l) => l.includes('حفظك على الجهاز ده بس')));
check('stumbled entry does not claim kingdom ready',
  !guest.linesAr.some((l) => l.includes('مملكتك جاهزة')));

const T0 = 1_700_000_000_000;
const win = resolveAbsenceWindow({
  lastSavedAtMs: T0, trustedSavedAtMs: T0,
  deviceNowMs: T0 + 100 * 3_600_000,
  trustedSample: {
    serverNowMs: T0 + 100 * 3_600_000,
    deviceNowMs: T0 + 100 * 3_600_000,
    performanceNowMs: 0, source: 'test',
  },
});
check('absence settles capped at 90 kingdom days',
  ABSENCE_MAX_SECONDS === 90 * 3600
  && win.elapsedSeconds === 90 * 3600 && win.wasCapped);

const ledger = readFileSync('src/game/goldLedgerView.ts', 'utf8');
check('ledger title scopes to treasury gold',
  ledger.includes("titleAr: 'سجل ذهب الخزينة — حركة ورصيد وسبب'"));
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor press declares it repairs nothing',
  advisor.includes('ولا يشغّل حد ولا يصلح السبب'));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('advice press labels declare routing only',
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2);

// Proven defects: technical محلي on player faces.
const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
check('market offline face names your device, not local mode',
  market.includes('مملكتك على جهازك بس')
  && !market.includes('الوضع المحلي نشط'));
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
check('shared-world face names your device, not local mode',
  !shared.includes('الوضع المحلي نشط')
  && !shared.includes('اللعب المحلي لا يتطلب')
  && shared.includes('اللعب على جهازك لا يتطلب حساباً.'));
const news = readFileSync('src/components/DevNewsPanel.tsx', 'utf8');
check('dev-news face names your device, not محليًا',
  !news.includes('تعمل محليًا فقط')
  && news.includes('هذه النسخة على جهازك بس.'));

check('version stamp V3.1046', Number(GAME_VERSION.replace('V3.','')) >= 1046,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
