// V3.796 — citizen-card health factors obey under-12-words law.
// computeHealthView returns each factor short, but CitizenCard joined
// them with ' · ' into ONE visual line (constitution + weak food +
// age + roofless + illness = 30+ words), violating احمد law
// (2026-12-17): details in full must not reach 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeHealthView } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const citizen: any = {
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, householdId: 1, wealth: 0,
  memories: [],
  illness: {
    diseaseId: 'flu', contractedMonth: TM - 3, monthsSick: 3,
    stage: 2, treatedMonths: 0, origin: 'onset',
  },
  needHistory7: [20, 20, 20, 20, 20, 20, 20],
  attrs: { ...template.attrs, health: 55 },
  birthMonth: TM - 65 * 12,
};
const view = computeHealthView(citizen, TM, fresh.cubes);
check('several health factors present', view.factorsAr.length >= 4,
  JSON.stringify(view.factorsAr));
for (const [i, f] of view.factorsAr.entries()) {
  check(`health factor ${i} under 12 words`, words(f) < 12,
    `${words(f)}:${f}`);
}
check('joined factors would break the law (defect shape)',
  words(view.factorsAr.join(' · ')) >= 12,
  `${words(view.factorsAr.join(' · '))}`);
check('factor meaning kept',
  view.factorsAr.some((f) => f.includes('بنيته الأساسية')) &&
  view.factorsAr.some((f) => f.includes('بلا سكن')) &&
  view.factorsAr.some((f) => f.includes('مريض')),
  JSON.stringify(view.factorsAr));

const card = readFileSync(
  new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
check('citizen card does not join health factors into one line',
  !card.includes("healthView.factorsAr.join(' · ')"));
check('citizen card renders each health factor on its own line',
  /healthView\.factorsAr\.map\(/.test(card));

check('version at least V3.796', Number(GAME_VERSION.replace('V3.', '')) >= 796, GAME_VERSION);
console.log(`\n==== V3.796 HEALTH FACTOR LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
