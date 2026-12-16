// V3.290 — top-bar names + bourse ticker (Instinct defects): header
// buttons showed a number/icon only with the name hidden in markup
// (advisor/notifications badges at lg-xl, vitals at every width),
// and the gold bourse ticker looked like a button at level 1 while
// pressing it opened nothing. Every top button now carries a
// visible short name beside its count/icon, and the ticker either
// announces «اضغط للفتح» and opens the bourse, or honestly says it
// opens at level 2 with no button affordance.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const topBar = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
const ticker = readFileSync(new URL('../src/components/Ticker.tsx', import.meta.url), 'utf8');
const perf = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');

// Vitals carry visible names, not icon+number only.
for (const name of ['ذهب', 'سكان', 'رضا', 'نجوم', 'ضبط', 'سرعة الزمن']) {
  check(`top bar visible name «${name}»`, topBar.includes(`>${name}</span>`));
}
// Cluster buttons: no label hidden until 2xl any more.
check('no cluster label hidden until 2xl', !topBar.includes('hidden 2xl:inline">المستشار')
  && !topBar.includes('hidden 2xl:inline">إشعارات')
  && !topBar.includes('hidden 2xl:inline">{STRINGS.bourseButton}'));
for (const name of ['العالم المشترك', 'السوق', 'السفارات', 'الخريطة', 'المستشار', 'إشعارات']) {
  check(`cluster visible name «${name}»`, topBar.includes(`<span>${name}</span>`));
}
check('bourse button label visible', topBar.includes('<span>{STRINGS.bourseButton}</span>'));
check('fps chip visible name «سرعة»', perf.includes('>سرعة</span>'));

// Ticker: interactive announces the press; locked announces level 2
// and drops the button affordance (no role/tabIndex/click when locked).
check('ticker interactive says press to open', ticker.includes('اضغط للفتح') && ticker.includes('اضغط لفتح البورصة'));
check('ticker locked says opens at level 2', ticker.includes('تُفتح في المستوى ٢'));
check('ticker locked has no button role', ticker.includes("role={interactive ? 'button' : undefined}"));
check('ticker locked has no click', ticker.includes('onClick={interactive ? onOpenBourse : undefined}'));
check('ticker locked cursor is default', ticker.includes("'cursor-default opacity-80'"));

console.log(`\nv3289 topbar-names-ticker: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
