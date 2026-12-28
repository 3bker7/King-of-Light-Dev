// V3.808 — palace class distribution is short visual lines.
// Inspector joined all five classes into one visible line
// («المستثمرون 1 · الأغنياء 2 · الطبقة المتوسطة 3 · الطبقة
// العاملة 4 · بلا عمل 5» = 13 words), against احمد law
// (2026-12-17): details in full under 12 words. Each present
// class now stands on its own line; counts unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  CLASS_LABELS_AR,
  classDistributionLinesAr,
} from '../src/game/classes';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const dist = { investor: 1, rich: 2, middle: 3, working: 4, unemployed: 5 };
const joined = [
  `${CLASS_LABELS_AR.investor} 1`,
  `${CLASS_LABELS_AR.rich} 2`,
  `${CLASS_LABELS_AR.middle} 3`,
  `${CLASS_LABELS_AR.working} 4`,
  `${CLASS_LABELS_AR.unemployed} 5`,
].join(' · ');
check('old joined line really reached 12 words', words(joined) >= 12, joined);

const lines = classDistributionLinesAr(dist);
check('each present class on its own line', lines.length === 5, lines.join('|'));
check('counts preserved in palace order',
  lines[0].includes('1') && lines[4].includes('5'), lines.join('|'));
check('each visual line under 12 words',
  lines.every((l) => words(l) < 12), lines.join('|'));
check('zero classes omitted, not invented',
  classDistributionLinesAr({ investor: 0, rich: 0, middle: 2, working: 0, unemployed: 0 }).length === 1);
check('empty distribution yields no lines',
  classDistributionLinesAr({ investor: 0, rich: 0, middle: 0, working: 0, unemployed: 0 }).length === 0);

const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('inspector renders class lines separately',
  inspector.includes('classDistributionLinesAr') &&
  !inspector.includes(".join(' · ') || '—'"));
check('version at least V3.808', Number(GAME_VERSION.replace('V3.', '')) >= 808, GAME_VERSION);

console.log(`\nv3808: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
