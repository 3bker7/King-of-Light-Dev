// V3.331 — advisor diagnosis/route/fix honesty: one view over the
// live first step, the stored monthly briefing after the stale
// filter and level gate, the stored daily briefings and the fax
// statuses. A remedy press only navigates/arms/opens/focuses — it
// never builds, pays, employs or fixes — and a fax whose route was
// opened is «فتحت طريقها», never «تم التنفيذ». Daily sections judge
// their empty message on the filtered lines, and an emptied monthly
// briefing is not a certificate that no new problem exists.
// No numbers changed.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, OfficeFax } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.331 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const view = advisorDiagnosisRouteFixView(fresh);
ok(view.titleAr === 'المستشار — تشخيص وطريق وإصلاح' &&
  view.monthlyMonth === null && view.monthlyStoredLines === 0,
  'fresh kingdom: no monthly briefing yet', view);
ok(view.linesAr.join(' ').includes('غيابه مش معناه إن مفيش مشكلة') &&
  view.linesAr.join(' ').includes('محسوبة من حال المملكة لحظة الفتح ومش محفوظة'),
  'missing briefing and live first step declared honestly');
ok(view.linesAr.join(' ').includes('الضغط ما بيبنيش ولا يدفع ولا يشغّل حد ولا يصلح السبب بنفسه') &&
  view.linesAr.join(' ').includes('مفيش ضمان إن خطوة واحدة تحل المشكلة كلها'),
  'a remedy press is navigation, not a fix');
ok(view.linesAr.join(' ').includes('«فتحت طريقها» مش معناها اتنفذت أو اتحلت'),
  'opened route never claimed executed or solved');

// Stored briefing: one resolved cause (arrears now zero), one
// level-locked route (bourse at level 1), one open route (house).
const stored = {
  ...fresh,
  arrears: 0,
  advisorBriefing: {
    month: fresh.totalMonths,
    topAction: { type: 'arm_theme', themeId: 'house' },
    lines: [
      { severity: 'critical', textAr: 'متأخرات رواتب 5 ذهب — تخفض رضا الشعب', action: { type: 'none' } },
      { severity: 'medium', textAr: 'راجع البورصة لبيع الفائض', action: { type: 'open_bourse' } },
      { severity: 'high', textAr: 'ابنِ بيتًا للأسرة المنتظرة', action: { type: 'arm_theme', themeId: 'house' } },
    ],
  },
} as unknown as GameState;
const storedView = advisorDiagnosisRouteFixView(stored);
ok(storedView.monthlyStoredLines === 3 && storedView.monthlyShownLines === 2 &&
  storedView.monthlyStaleDropped === 1,
  'resolved cause dropped from the shown monthly lines', storedView);
ok(storedView.monthlyLockedRoutes === 1 && storedView.monthlyRouteButtons === 1,
  'locked bourse route counted, only the open route keeps a button', storedView);
ok(storedView.linesAr.join(' ').includes('ده مش تشخيص لحظي لكل مشكلة جديدة'),
  'stored briefing never sold as a live diagnosis');

// Daily + fax counts read the stored records as they are.
const fax = (id: string, status: OfficeFax['status']): OfficeFax => ({
  id, office: 'housing', month: 0, textAr: 'برقية', status,
} as OfficeFax);
const withRecords = {
  ...fresh,
  advisorDailyBriefings: [
    { day: 1, read: false, events: [], missing: [], guidance: [] },
    { day: 2, read: true, events: [], missing: [], guidance: [] },
  ],
  officeFaxes: [fax('a', 'unread'), fax('b', 'acted'), fax('c', 'dismissed'), fax('d', 'read')],
} as unknown as GameState;
const recordsView = advisorDiagnosisRouteFixView(withRecords);
ok(recordsView.dailyStoredDays === 2 && recordsView.dailyUnread === 1 &&
  recordsView.linesAr.join(' ').includes('المحفوظ آخر 7 أيام بس'),
  'daily stored days, unread and the 7-day cap declared', recordsView);
ok(recordsView.faxTotal === 4 && recordsView.faxUnread === 1 &&
  recordsView.faxRouteOpened === 1 && recordsView.faxDismissed === 1,
  'fax statuses counted, acted is route-opened only', recordsView);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = advisorDiagnosisRouteFixView(sim);
ok(sim.population === sim.citizens.length &&
  simView.linesAr.length === 6 && simView.faxTotal === sim.officeFaxes.length,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: overlay reads the one view; no execution claim survives;
// daily empty messages judge the filtered lines.
const overlay = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('advisorDiagnosisRouteFixView(state, isDeveloper)') &&
  overlay.includes('advisorView.titleAr') && overlay.includes('advisorView.linesAr.map'),
  'advisor overlay reads the one view');
ok(!overlay.includes("label: 'تم التنفيذ'") && overlay.includes("label: 'فتحت طريقها'") &&
  !overlay.includes('تنفيذ توصية الموجز') && overlay.includes('فتح طريق توصية الموجز'),
  'no executed claim on a navigation press');
ok(overlay.includes('dailyMissingShown.length === 0') &&
  overlay.includes('dailyGuidanceShown.length === 0') &&
  !overlay.includes('الأوضاع مستقرة حالياً'),
  'daily empty judged on filtered lines, monthly empty is no stability certificate');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3331 advisor diagnosis/route/fix: all ok');
