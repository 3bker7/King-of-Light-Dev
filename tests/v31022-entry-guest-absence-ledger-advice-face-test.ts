// V3.1022 — entry percent / guest save / absence cap / gold
// ledger scope / population-satisfaction advice press, verified
// by execution. Failed entry unit never raises percent to 100;
// guest save is device-only with no cloud copy; absence settles
// capped at 90 kingdom days. Gold ledger is treasury gold only;
// advice press only routes, never repairs. Proven face defects
// fixed: satisfaction line promised «الحل» and named bare
// «سجل الذهب»; absence gate/toast/visit labels used technical
// «موثوق». Wording only. No economy numbers changed.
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

// Entry percent execution: failed unit keeps percent below 100.
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed entry unit never raises percent to 100',
  oneFailed.percent < 100);
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);

// Guest face: device-only save declared, no cloud promise.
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

// Absence execution: 100 trusted hours cap at 90 kingdom days.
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

// Ledger scope + advice press faces.
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
check('satisfaction line names route, not fix',
  hud.includes('الطريق من أزرار الأسباب تحت')
  && !hud.includes('الحل من أزرار الأسباب تحت'));
check('satisfaction line names treasury gold ledger',
  hud.includes('سجل ذهب الخزينة')
  && !hud.includes('أو سجل\\nالذهب'));
check('satisfaction press declares it builds/pays nothing',
  hud.includes('مش بتبني ولا تدفع ولا تشغّل عمال'));
const ledger = readFileSync('src/game/goldLedgerView.ts', 'utf8');
check('ledger title scopes to treasury gold',
  ledger.includes("titleAr: 'سجل ذهب الخزينة — حركة ورصيد وسبب'"));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('advice press labels declare routing only',
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2);

// Plain words: no technical موثوق on absence/visit faces.
const app = readFileSync('src/App.tsx', 'utf8');
const world = readFileSync('src/net/worldTypes.ts', 'utf8');
check('absence gate face carries no موثوق word',
  !app.includes('موثوق'));
check('visit presence labels carry no موثوق word',
  !world.includes('موثوق'));

check('version stamp V3.1022', Number(GAME_VERSION.replace('V3.','')) >= 1022,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
