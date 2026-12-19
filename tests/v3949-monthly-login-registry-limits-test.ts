// V3.949 — monthly goals / daily login + civil registry claims
// verified by execution. Monthly and login rewards pay only on the
// «استلم الجائزة» press as a game grant; login recording is local
// device recording, not server presence proof. Deceased
// monthsWorked is always written 0 and never displayed, and no
// face promises a historical work record. Face defect fixed: the
// unready goal chip said «الجائزة عند الإكمال», implying the
// reward arrives at completion although completion only readies
// it and the player must press to claim. No economy numbers
// changed.
import { readFileSync, readdirSync } from 'node:fs';
import {
  monthlyRewardsView,
  loginDayHourView,
  claimPressFundingSpendView,
} from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const now = Date.now();

// Monthly execution/face: manual claim, game grant, no auto pay.
const monthly = monthlyRewardsView(undefined, 0, now);
check('monthly declares completion alone does not pay',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.'),
  monthly.linesAr.join(' | '));
check('monthly declares manual claim press',
  monthly.linesAr.includes('اضغط «استلم الجائزة» بنفسك.'));
check('monthly declares grant without treasury deduction',
  monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.'));
check('monthly lines under 12 words',
  monthly.linesAr.every(segmentsUnder12),
  monthly.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Login execution/face: local recording, no server proof.
const login = loginDayHourView(undefined, 0, now);
check('login declares local device recording',
  login.linesAr.includes('التسجيل على جهازك بس.'),
  login.linesAr.join(' | '));
check('login declares no server presence proof',
  login.linesAr.includes('مش تأكيد رسمي لحضورك.'));
check('login declares minutes are game-running only',
  login.linesAr.includes('الدقائق واللعبة شغالة بس.') &&
    login.linesAr.includes('مش تأكيد إنك بتتفاعل بنفسك.'));
check('login lines under 12 words',
  login.linesAr.every(segmentsUnder12),
  login.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Claim face: local record, no server anti-tamper proof.
const claim = claimPressFundingSpendView(undefined, 0, 0, 0, false, 0, now);
check('claim declares local record, no server proof',
  claim.linesAr.includes('سجل الاستلام في حفظك على جهازك.') &&
    claim.linesAr.includes('مش تأكيد رسمي ضد التلاعب.'),
  claim.linesAr.join(' | '));
check('claim lines under 12 words',
  claim.linesAr.every(segmentsUnder12),
  claim.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

// Civil registry: monthsWorked zero, undisplayed, no work history.
const mortality = readFileSync('src/game/mortality.ts', 'utf8');
check('deceased monthsWorked always written zero',
  mortality.includes('monthsWorked: 0'));
const components = readdirSync('src/components')
  .filter((f) => f.endsWith('.tsx'));
const displayedIn = components.filter((f) =>
  readFileSync(`src/components/${f}`, 'utf8').includes('monthsWorked'));
check('monthsWorked not displayed in any component',
  displayedIn.length === 0, displayedIn.join(','));
const faceText = components
  .map((f) => readFileSync(`src/components/${f}`, 'utf8')).join('\n');
check('no face promises historical work record',
  !/سنين خدمة|سنوات خدمة|شهور عمل|أشهر عمل|سجل عمل تاريخي|مدة الخدمة/.test(faceText));

// Face defect: unready chip must not imply arrival at completion.
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
check('unready chip does not promise reward at completion',
  !objectives.includes("'الجائزة عند الإكمال'"));
check('unready chip declares manual claim after completion',
  objectives.includes("'بعد الإكمال تستلمها بنفسك'"));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 949, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3949 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
