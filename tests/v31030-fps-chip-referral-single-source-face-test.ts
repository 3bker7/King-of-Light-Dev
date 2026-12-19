// V3.1030 — player top-bar perf chip shows no raw number;
// referral details live in Settings only, old conflicting
// promises removed from diamond store and challenges.
import { readFileSync } from 'node:fs';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { openGoalLines, createOpenGoalsState } from '../src/game/openGoals';
import { referralView } from '../src/game/referral';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

check('version stamp V3.1030', GAME_VERSION === 'V3.1030', GAME_VERSION);

// FpsChip: developer-gated raw number, player reads band only.
const perf = src('src/components/perf.tsx');
const chip = perf.slice(perf.indexOf('export function FpsChip'));
const topBar = src('src/components/TopBar.tsx');
check('FpsChip takes developerMode', chip.includes('developerMode'));
check('TopBar passes isDeveloper to FpsChip',
  /<FpsChip[\s\S]{0,400}developerMode=\{isDeveloper\}/.test(topBar));
check('raw number only for developer',
  chip.includes("developerMode && typeof fps === 'number' ? fps : fpsBandLabel(fps)"));
check('aria has no raw number for player',
  chip.includes('سلاسة اللعب: ${fpsBandLabel(fps)}'));
check('no bare fps number render left in chip',
  !chip.includes("{typeof fps === 'number' ? fps : '—'}"));
check('quality menu kept', chip.includes('جودة الرسوم') && chip.includes('onQualityModeChange'));

// Referral single source: Settings (Modals) keeps full view.
const modals = src('src/components/Modals.tsx');
check('settings keeps referralView', modals.includes('referralView({'));
const settings = referralView({ signedIn: false, citizens: 10 });
check('settings still declares rewards',
  settings.linesAr.some((l) => l.includes('الداعي: 10 ماس'))
  && settings.linesAr.some((l) => l.includes('المدعو: 20 ماس')));

// Challenges: pointer only, no duplicated details.
const objectives = src('src/components/Objectives.tsx');
check('objectives has no referralView details', !objectives.includes('referralView'));
check('objectives points to settings',
  objectives.includes('تفاصيل الدعوة موجودة في الإعدادات'));

// Monthly/challenge view: no referral reward numbers.
const monthly = { linesAr: openGoalLines(createOpenGoalsState(), 0) };
check('monthly view has no referral numbers',
  !monthly.linesAr.some((l) => /الداعي:|المدعو|10 ماس و3|20 ماس/.test(l)),
  monthly.linesAr.join(' | '));
check('monthly view points to settings',
  monthly.linesAr.includes('تفاصيل الدعوة موجودة في الإعدادات.'));

// Diamond store: old 3/7/3 promises gone, pointer only.
const diamond = diamondBalanceView(0);
check('diamond store old promises gone',
  !diamond.linesAr.some((l) => /كود صديق جديد|صديق يكمل 15|تحالف أكثر من 3 لاعبين =|جوائز الدعوة/.test(l)),
  diamond.linesAr.join(' | '));
check('diamond store points to settings',
  diamond.linesAr.includes('تفاصيل الدعوة موجودة في الإعدادات.'));
check('diamond lines under 12 words',
  diamond.linesAr.every((l) => words(l) < 12));
check('monthly lines under 12 words',
  monthly.linesAr.every((l) => words(l) < 12));

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
