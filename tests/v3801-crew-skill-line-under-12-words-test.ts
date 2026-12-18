// V3.801 — crew-skill line obeys under-12-words law.
// The Inspector explained the crew skill factor in ONE visual line
// of 15 words with technical wording («ترفع إيقاع الإنتاج بنفس
// العامل الذي يقرأه محرك الإنتاج»), violating احمد law
// (2026-12-17): details in full must not reach 12 words. The line
// now says the same plainly: factor, production faster by the same
// ratio, and x1.00 with no practice. No skill numbers change.
import { readFileSync } from 'node:fs';
import { skillFactorForWorkers } from '../src/game/skills';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Behavioral: a practiced crew really earns a factor above 1, and
// a crew with no practice sits exactly at the x1.00 baseline the
// line names.
const practiced = ({
  id: 1, jobThemeId: 'bakery', skills: { bakery: 25 },
} as unknown) as Citizen;
const novice = ({
  id: 2, jobThemeId: 'bakery', skills: {},
} as unknown) as Citizen;
const factor = skillFactorForWorkers([practiced], 'bakery');
check('practiced crew factor is real and above baseline',
  factor === 1.5, `${factor}`);
check('no-practice crew factor is exactly the named baseline',
  skillFactorForWorkers([novice], 'bakery') === 1);

const line = `مهارة الطاقم ×${factor.toFixed(2)}: الإنتاج أسرع بنفس النسبة. و×1.00 بلا ممارسة.`;
check('crew-skill line is under 12 words', words(line) < 12,
  `${words(line)} ${line}`);
check('old line would break the law (defect shape)',
  words(`مهارة الطاقم: ×${factor.toFixed(2)} — ترفع إيقاع الإنتاج بنفس العامل الذي يقرأه محرك الإنتاج (1.00 بلا ممارسة).`) >= 12);

const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('inspector shows the short plain crew-skill line',
  inspector.includes('مهارة الطاقم ×{crewSkillFactor.toFixed(2)}: الإنتاج أسرع بنفس النسبة. و×1.00 بلا ممارسة.'));
check('old technical crew-skill line is gone',
  !inspector.includes('العامل الذي يقرأه محرك الإنتاج'));

check('version is V3.801', GAME_VERSION === 'V3.801', GAME_VERSION);
console.log(`\n==== V3.801 CREW SKILL LINE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
