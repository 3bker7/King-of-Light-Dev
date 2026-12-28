// V3.2380 — «الشهر 0» display +1 everywhere a 0-based month
// coordinate reaches the player's face. totalMonths starts
// at 0 (gameState.ts) and derivedMonths = floor((day-1)/30),
// so days 1-30 are coordinate month 0; the player label is
// coordinate+1, already applied in entryScreen, Modals and
// Inspector hotel guests. Instinct live V3.2378/V3.2379:
// «الشهر 0 · يوم 11». Team audit GO display-only: every
// stamp below is the coordinate (totalMonths / nextTotalMonths
// at the event), so +1 at render fixes old saves retroactively
// with no migration. Province events (AwayReport/ProvincePanel
// ev.month) are already 1-based labels and must NOT change;
// openGoals M is a real calendar key. Geometry: the header
// line keeps one digit (0 -> 1) inside the pinned panels
// (advisor max-w-580, palace max-w-520); portrait 390 and
// landscape 844 models from proven classes, not live DOM.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { formatGameMonthAr } from '../src/game/mortality';
import { populationLedgerMonthLabelAr } from '../src/game/hudDetails';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const advisor = read('src/components/AdvisorOverlay.tsx');
const palace = read('src/components/PalaceOfficesOverlay.tsx');
const citizen = read('src/components/CitizenCard.tsx');
const run = read('scripts/run-tests.mjs');
ok('version at least V3.2380', Number(GAME_VERSION.replace('V3.', '')) >= 2380);
ok('guard in curated list', run.includes('v32380-month-zero-display-test.ts'));
ok('advisor header month +1', advisor.includes('الشهر {state.totalMonths + 1}'));
ok('palace header month +1', palace.includes('الشهر {totalMonths + 1}'));
ok('advisor due/lock/briefing/fax/decree +1',
  advisor.includes('ميعاد التسليم شهر {c.dueMonth + 1}') &&
  advisor.includes('الاختيار مقفل حتى شهر {salarySystem.lockedUntilMonth + 1}') &&
  advisor.includes('تحديث شهر {state.advisorBriefing.month + 1}') &&
  advisor.includes('شهر {fax.month + 1}') &&
  advisor.includes('شهر {dec.month + 1}'));
ok('citizen decision/record +1',
  citizen.includes('شهر {decisionView.month + 1}') &&
  citizen.includes('شهر {record.month + 1}'));
ok('palace fax/records/visa +1',
  palace.includes('شهر {latestHousingFax.month + 1}') &&
  (palace.match(/شهر \{rec\.month \+ 1\}/g) ?? []).length === 2 &&
  palace.includes('{rec.month + 1}'));
ok('game text stamps +1',
  read('src/game/advisor.ts').includes('لشهر ${state.advisorBriefing.month + 1}') &&
  read('src/game/dailyBond.ts').includes('قرار شهر ${d.month + 1}') &&
  read('src/game/supplyContracts.ts').includes('ميعاده شهر ${c.dueMonth + 1}') &&
  read('src/game/gameState.ts').includes('الاختيار مقفل حتى شهر ${lockedUntilMonth + 1}') &&
  read('src/game/gameState.ts').includes('${current.lockedUntilMonth + 1}'));
ok('formatGameMonthAr founding month is شهر 1, pre-founding untouched',
  formatGameMonthAr(0) === 'شهر 1' && formatGameMonthAr(11) === 'شهر 12' &&
  formatGameMonthAr(-2).startsWith('قبل التأسيس'));
ok('ledger label coordinate +1, relative labels untouched',
  populationLedgerMonthLabelAr(2, 5) === 'شهر المملكة 3' &&
  populationLedgerMonthLabelAr(5, 5) === 'الشهر الحالي' &&
  populationLedgerMonthLabelAr(4, 5) === 'الشهر الماضي');
ok('province ev.month NOT incremented (already 1-based)',
  read('src/components/AwayReport.tsx').includes('شهر {ev.month}') &&
  !read('src/components/AwayReport.tsx').includes('ev.month + 1') &&
  !read('src/components/ProvincePanel.tsx').includes('ev.month + 1'));
ok('no raw coordinate month left on advisor/palace/citizen face',
  !/الشهر \{state\.totalMonths\}/.test(advisor) &&
  !/الشهر \{totalMonths\}/.test(palace) &&
  !/شهر \{(fax|dec|decisionView|record|latestHousingFax|rec)\.month\}/.test(advisor + palace + citizen));
// Geometry models from pinned classes: advisor panel
// w-full max-w-[580px], palace max-w-[520px], header line
// text-xs tabular; digit count unchanged 0->1.
ok('advisor panel class pinned', advisor.includes('game-panel w-full max-w-[580px]'));
ok('palace panel class pinned', palace.includes('game-panel w-full max-w-[520px]'));
const lineW = (month: number) => `الشهر ${month} · يوم 11 · الخزنة 1308 ذهب و60 فضة`.length * 6.5;
ok('portrait 390: header line fits panel inner width, same width 0->1',
  lineW(1) === lineW(0) && lineW(1) < 390 - 32 - 44);
ok('landscape 844: header line fits max-w panel, same width 0->1',
  lineW(1) === lineW(0) && lineW(1) < 580 - 32 - 44);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
