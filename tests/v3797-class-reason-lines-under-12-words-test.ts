// V3.797 — citizen-card class reasons obey under-12-words law.
// explainClassAr returns separate reasons, but CitizenCard joined
// them with ' · ' into ONE visual line (private wage + net worth
// = 24 words), and the private-wage reason alone reached 13 words
// with a three-word job name — violating احمد law (2026-12-17):
// details in full must not reach 12 words.
import { readFileSync } from 'node:fs';
import { explainClassAr } from '../src/game/classes';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const TM = 200;
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 10, birthMonth: TM - 30 * 12,
  homeCubeId: 130, inCamp: false,
  jobThemeId: 'sheep_pasture', jobCubeId: 7, jobSlot: 0, employerId: 900,
  spouseId: null, wealth: 10, opinionOfKing: 0, wageSilver: 0,
  ...patch,
} as Citizen);
const owner = citizen({
  id: 900, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
});
const cube = ({
  id: 7, owner: 'player', themeId: 'sheep_pasture', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: 900,
} as unknown) as Cube;

const view = explainClassAr(citizen(), [owner, citizen()], [cube], TM);
check('several class reasons present', view.reasonsAr.length >= 2,
  JSON.stringify(view.reasonsAr));
for (const [i, r] of view.reasonsAr.entries()) {
  check(`class reason ${i} under 12 words`, words(r) < 12,
    `${words(r)}:${r}`);
}
check('joined reasons would break the law (defect shape)',
  words(view.reasonsAr.join(' · ')) >= 12,
  `${words(view.reasonsAr.join(' · '))}`);
check('reason meaning kept',
  view.reasonsAr.some((r) => r.includes('لصاحب مشروع خاص')) &&
  view.reasonsAr.some((r) => r.includes('شهري')) &&
  view.reasonsAr.some((r) => r.includes('صافي ثروته')) &&
  view.reasonsAr.some((r) => r.includes('فلوس في الإيد')),
  JSON.stringify(view.reasonsAr));

const card = readFileSync(
  new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
check('citizen card does not join class reasons into one line',
  !card.includes("classView.reasonsAr.join(' · ')"));
check('citizen card renders each class reason on its own line',
  /classView\.reasonsAr\.map\(/.test(card));

check('version is V3.797', GAME_VERSION === 'V3.797', GAME_VERSION);
console.log(`\n==== V3.797 CLASS REASON LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
