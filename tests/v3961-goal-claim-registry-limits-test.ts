// V3.961 — goal claim / daily login + civil registry claims
// verified by execution. Completion only readies a reward; the
// «استلم الجائزة» press pays it as a game grant with zero
// treasury cost, and daily-login recording is local device
// recording, not server presence proof. Deceased monthsWorked
// is always written 0 and never displayed, and no face promises
// a historical work record, service years or work months.
// Face defects fixed: the personal-goal defer refusal toast
// assembled one 14+ word segment (label included) above the
// under-12-words law; the eternal-record grave line assembled
// a 12-word segment when visits exist and its explicit break
// would be swallowed without whitespace-pre-line. No economy
// numbers changed.
import { readFileSync, readdirSync } from 'node:fs';
import {
  monthlyRewardsView,
  loginDayHourView,
  claimPressFundingSpendView,
  openGoalRewardCostSilver,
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

// Execution: goal reward treasury cost is exactly zero (grant).
check('goal reward treasury cost zero by execution',
  openGoalRewardCostSilver(
    { coins: 5, goldPerCitizen: 45, silverPerCitizen: 0, goldFlat: 0 },
    36, 1000) === 0);

// Monthly/login/claim face: manual press, grant, local record.
const monthly = monthlyRewardsView(undefined, 0, now);
check('monthly declares completion alone does not pay',
  monthly.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    monthly.linesAr.includes('اضغط «استلم الجائزة» بنفسك.'),
  monthly.linesAr.join(' | '));
check('monthly declares grant without treasury deduction',
  monthly.linesAr.includes('المنحة مش بتتخصم من الخزينة.'));
check('monthly lines under 12 words',
  monthly.linesAr.every(segmentsUnder12),
  monthly.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

const login = loginDayHourView(undefined, 0, now);
check('login declares local recording, no server proof',
  login.linesAr.includes('التسجيل على جهازك بس.') &&
    login.linesAr.includes('مش تأكيد رسمي لحضورك.'),
  login.linesAr.join(' | '));
check('login declares manual claim, grant not treasury',
  login.linesAr.includes('الإكمال لوحده مش بيصرف.') &&
    login.linesAr.includes('المنحة مش بتتخصم من الخزينة.'));
check('login lines under 12 words',
  login.linesAr.every(segmentsUnder12),
  login.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));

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

// Face defect 1: defer refusal toast segment split under 12.
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
check('defer refusal toast breaks before claim instruction',
  gameState.includes(
    'جاهزة (${pg.chosen?.labelAr ?? \'هدفك الحالي\'}) —\\nاستلمها الأول، التأجيل مش هيضيّعها'));

// Face defect 2: grave line break preserved in display.
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('grave line breaks before visits count',
  palace.includes('` ·\\nزاره أهله ${timesObjectCountAr(grave.visits)}`'));
check('grave line display preserves breaks',
  /whitespace-pre-line[^>]*>\s*\{grave &&/.test(palace) ||
    palace.includes(
      'className="text-xs font-bold text-[#5E5142] tabular-nums-latin whitespace-pre-line"'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 961, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3961 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
