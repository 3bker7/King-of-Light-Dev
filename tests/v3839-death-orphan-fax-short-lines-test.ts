// V3.839 — registry death/orphan faxes joined up to five two-word
// names into one visual line past احمد's under-12 law (2026-12-17).
import { readFileSync } from 'node:fs';
import {
  deathsNoticeLinesAr,
  formatDeathsNoticeAr,
  orphanFaxTextAr,
} from '../src/game/mortality';
import { sanitizeOfficeFaxesOnHydrate } from '../src/game/advisor';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const names = ['محمود الخطيب', 'سامي المغربي', 'نور الخباز', 'فارس الخطيب', 'بدر الملاح'];
const deaths = [...names, 'عمر النوبي', 'سلمى الراعي'].map(
  (name, i) => ({ name, citizenId: i + 1 }) as never,
);
const notice = formatDeathsNoticeAr(deaths);
const noticeLines = notice.split('\n');
check('death notice title own line', noticeLines[0].includes('7 وفيات هذا الشهر'), notice);
check('each shown deceased own line',
  names.every((n) => noticeLines.includes(n)), notice);
check('death remainder own line', noticeLines.includes('+2 آخرون'), notice);
check('every death notice line under 12 words',
  noticeLines.every((l) => words(l) < 12), notice);

const one = formatDeathsNoticeAr([deaths[0]]);
check('single death name own line',
  one.split('\n').length === 2 && one.split('\n')[1] === names[0], one);
check('no deaths no notice', formatDeathsNoticeAr([]) === '');
check('lines helper matches notice',
  deathsNoticeLinesAr(names, 7, 2).join('\n') === notice, notice);

const orphan = orphanFaxTextAr([...names, 'عمر النوبي'], 4);
const orphanLines = orphan.split('\n');
check('orphan title own line', orphanLines[0].includes('أسرة يتيمة (#4)'), orphan);
check('each shown orphan own line',
  names.every((n) => orphanLines.includes(n)), orphan);
check('orphan remainder and facts own lines',
  orphanLines.includes('+1 آخرون') &&
  orphanLines.some((l) => l.includes('بحاجة لاهتمام الملك')) &&
  orphanLines.some((l) => l.includes('الأطفال باقون في مسكنهم')), orphan);
check('every orphan fax line under 12 words',
  orphanLines.every((l) => words(l) < 12), orphan);

// Old saves: joined faxes rebuild from their own stored names/counts.
const oldDeaths = sanitizeOfficeFaxesOnHydrate([{
  id: 'fax-death-9', month: 9, office: 'registry', status: 'unread',
  textAr: `سُجّلت 7 وفيات هذا الشهر: ${names.join('، ')} +2 آخرون.`,
} as never])[0].textAr;
check('old joined death fax rebuilt short',
  oldDeaths.split('\n').every((l) => words(l) < 12) &&
  names.every((n) => oldDeaths.split('\n').includes(n)) &&
  oldDeaths.split('\n').includes('+2 آخرون'), oldDeaths);

const oldOrphan = sanitizeOfficeFaxesOnHydrate([{
  id: 'fax-orphan-9-4', month: 9, office: 'registry', status: 'unread',
  textAr: `أسرة يتيمة (#4): ${names.join('، ')} +1 آخرون بحاجة لاهتمام\nالملك — الأطفال باقون في مسكنهم.`,
} as never])[0].textAr;
check('old joined orphan fax rebuilt short',
  oldOrphan.split('\n').every((l) => words(l) < 12) &&
  names.every((n) => oldOrphan.split('\n').includes(n)) &&
  oldOrphan.split('\n').includes('+1 آخرون'), oldOrphan);

const mortality = read('src/game/mortality.ts');
check('joined name sentences gone from mortality',
  !mortality.includes("shown.join('، ')"), 'joined names remain');

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
