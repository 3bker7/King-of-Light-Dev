// V3.1010 — Instinct candidate + alert/visit + guest/loading
// claims re-verified by execution: an alert/advice press only
// routes (never builds, pays or repairs), visit movement is
// display-only in the visit (never a live broadcast), a guest
// save is device-only, and the loading percent counts settled
// units only so a failed unit never reaches 100. Face defects:
// the away modal still used the technical word «موثّق», the
// visit presence label still said «محاكاة زيارة», an alert
// route label promised «التحالف والسفارات» although embassies
// are bilateral only, and a shortage route label said
// «بناء مصدر» although its handler only arms the build menu.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { resolveAbsenceWindow } from '../src/game/absenceClock';
import { entryProgressDetail, BOOT_UNITS }
  from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(p, 'utf8');

// Away modal: no technical «موثّق» on the player face, in any
// clock branch, and the meaning stays declared in plain words.
const now = Date.UTC(2026, 11, 19, 12);
const branches = [
  resolveAbsenceWindow({
    deviceNowMs: now, lastSavedAtMs: now - 3_600_000,
    trustedSavedAtMs: null, trustedSample: { serverNowMs: now } as any,
  }),
  resolveAbsenceWindow({
    deviceNowMs: now, lastSavedAtMs: now - 3_600_000,
    trustedSavedAtMs: now - 3_600_000, trustedSample: null,
  }),
  resolveAbsenceWindow({
    deviceNowMs: now, lastSavedAtMs: now,
    trustedSavedAtMs: now + 60_000, trustedSample: { serverNowMs: now } as any,
  }),
  resolveAbsenceWindow({
    deviceNowMs: now, lastSavedAtMs: now - 3_600_000,
    trustedSavedAtMs: now - 3_600_000, trustedSample: { serverNowMs: now } as any,
  }),
];
check('away declarations carry no technical documented word',
  branches.every((b) => !/موثّق|موثق|توثيق/.test(b.declarationAr)),
  branches.map((b) => b.declarationAr).join(' | '));
check('away declarations still name the outside-device time',
  branches[3].declarationAr.includes('اتحسبت غيبتك بالوقت الصح'),
  branches[3].declarationAr);
const absenceView = src('src/game/absenceView.ts');
check('away modal lines carry no documented word',
  !/موثّق|موثقة/.test(absenceView));

// Alert/advice press routes only; visit is display-only.
const advisor = src('src/game/advisor.ts');
check('advisor declares press builds/pays/repairs nothing',
  advisor.includes('الضغط ما بيبنيش ولا يدفع.')
  && advisor.includes('ولا يشغّل حد ولا يصلح السبب.'));
const alerts = src('src/game/buildingAlerts.ts');
check('alerts declare no store/promise/spend',
  alerts.includes('مش مخزن ولا وعد، ما بيصرفش'));
check('alert shortage route arms, never promises building',
  !alerts.includes('labelAr: `بناء مصدر')
  && alerts.includes('labelAr: `جهّز بناء مصدر'));
check('alert embassy route names bilateral embassies only',
  !alerts.includes("labelAr: 'التحالف والسفارات'")
  && alerts.includes("labelAr: 'السفارات الثنائية'"));
const worldTypes = src('src/net/worldTypes.ts');
check('visit presence label is plain, no live broadcast',
  !worldTypes.includes('محاكاة زيارة')
  && worldTypes.includes('للعرض في الزيارة')
  && worldTypes.includes('مش بثًا حيًا'));
const shape = src('src/game/kingdomShape.ts');
check('visit face declares not a live broadcast',
  shape.includes('مش بثًا حيًا من مملكته'));

// Guest save device-only; percent settled units only.
const entry = src('src/components/EntryExperience.tsx');
check('guest buttons declare device-only save',
  entry.includes('اللعب كضيف — الحفظ على هذا الجهاز فقط')
  && entry.includes('تسجيل الخروج والمتابعة كضيف — حفظ الجهاز فقط')
  && entry.includes('تقدر تدخل كضيف — حفظ الجهاز فقط.'));
const allDone: Record<string, boolean> = {};
for (const u of BOOT_UNITS) allDone[u.id] = true;
check('percent 100 only when every unit settled',
  entryProgressDetail(allDone).percent === 100);
const oneFailed = entryProgressDetail(allDone, [BOOT_UNITS[0].id]);
check('a failed unit keeps percent below 100',
  oneFailed.percent < 100 && oneFailed.failedUnits === 1,
  JSON.stringify(oneFailed));
const noneDone = entryProgressDetail({});
check('nothing settled is zero percent', noneDone.percent === 0);

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1010', ver >= 1010, GAME_VERSION);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
