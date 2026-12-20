// V3.809 — population movement causes are short visual lines.
// formatPopulationCausesAr joined every cause plus the net into
// one visible line («حركة السكان: 3 مولود جديد · 2 وافد جديد ·
// 1 وفاة · 2 غادر المملكة — صافي الزيادة 2» = 16 words) in the
// away report and the people inspector, against احمد law
// (2026-12-17): details in full under 12 words. Each cause and
// the net now stand on their own line; counts unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  formatPopulationCausesAr,
  populationCausesLinesAr,
} from '../src/game/family';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const all = { births: 3, arrivals: 2, deaths: 1, emigrated: 2 };
const oldJoined =
  'حركة السكان: 3 مولود جديد · 2 وافد جديد · 1 وفاة · 2 غادر المملكة — صافي الزيادة 2';
check('old joined line really reached 12 words', words(oldJoined) >= 12, oldJoined);

const lines = populationCausesLinesAr(all);
check('header, four causes and net each on own line',
  lines.length === 6, lines.join('|'));
check('every cause count preserved',
  lines.some((l) => l.includes('3 مولود جديد')) &&
  lines.some((l) => l.includes('2 وافد جديد')) &&
  lines.some((l) => l.includes('1 وفاة')) &&
  lines.some((l) => l.includes('2 مواطنًا غادر المملكة')),
  lines.join('|'));
check('net preserved on its own line',
  lines[lines.length - 1].includes('صافي الزيادة 2'), lines.join('|'));
check('each visual line under 12 words',
  lines.every((l) => words(l) < 12), lines.join('|'));
check('formatted text is the same lines, newline-joined',
  formatPopulationCausesAr(all) === lines.join('\n'),
  formatPopulationCausesAr(all));
check('zero causes omitted, not invented',
  populationCausesLinesAr({ births: 2, arrivals: 0, deaths: 0, emigrated: 0 })
    .length === 3);
check('negative net named honestly',
  populationCausesLinesAr({ births: 0, arrivals: 0, deaths: 2, emigrated: 1 })
    .some((l) => l.includes('صافي النقصان 3')));
check('zero movement stays one honest line',
  formatPopulationCausesAr({ births: 0, arrivals: 0, deaths: 0, emigrated: 0 }) ===
    'لم يتغير عدد السكان');

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
check('away report preserves the line breaks',
  /whitespace-pre-line[^>]*>\s*\{formatPopulationCausesAr/.test(away));
check('inspector preserves the line breaks',
  inspector.includes('whitespace-pre-line') &&
  inspector.includes('formatPopulationCausesAr'));
check('hud transition no longer glues causes mid-sentence',
  !hud.includes('— ${formatPopulationCausesAr(latest)}'));
check('version bumped to V3.809', GAME_VERSION === 'V3.809', GAME_VERSION);

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
