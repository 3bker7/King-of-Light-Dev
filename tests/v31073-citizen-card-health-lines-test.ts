// V3.1073 — citizen-card health lines under احمد's 12-word law.
// Instinct read an 18-word health line live on V3.1070; ChatGPT
// proved the illness line joins disease + duration + symptoms +
// origin into one visual line, and the treatment line's \n was
// collapsed because its div had no whitespace-pre-line. Fix: the
// illness line breaks before the symptoms, and both health divs
// render pre-line. Every disease x treated/untreated variant is
// generated and each visual line must stay under 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { DISEASES, formatCitizenCardHealth } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
check('boot stamp >=V3.1073', Number(GAME_VERSION.split('.')[1]) >= 1073, GAME_VERSION);

const fresh = createFreshGameState(99);
const template: any = fresh.citizens[0];
const TM = 24;
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

for (const d of DISEASES) {
  for (const treatedMonths of [0, 2]) {
    const citizen: any = {
      ...template, illness: {
        diseaseId: d.id, contractedMonth: TM - 3, monthsSick: 3,
        stage: 2, treatedMonths, origin: 'contagion',
      },
    };
    const view = formatCitizenCardHealth(citizen, TM);
    const lines = [
      ...(view.illnessLineAr ?? '').split('\n'),
      ...(view.treatmentLineAr ?? '').split('\n'),
      ...view.factorsAr.flatMap((f) => f.split('\n')),
    ].filter((l) => l.trim());
    const worst = Math.max(...lines.map(words));
    check(`${d.id} treated=${treatedMonths}: every health line <12 words`,
      worst < 12, `worst ${worst}: ${lines.find((l) => words(l) === worst)}`);
    check(`${d.id} treated=${treatedMonths}: illness named`,
      (view.illnessLineAr ?? '').includes(d.nameAr), view.illnessLineAr ?? '');
  }
}

// The card must actually render the breaks (pre-line), or the
// split lines collapse back into one visual line.
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
const illnessDiv = card.match(/healthView\.illnessLineAr && \(\s*<div className="([^"]+)"/)?.[1] ?? '';
const treatmentDiv = card.match(/healthView\.treatmentLineAr && \(\s*<div className="([^"]+)"/)?.[1] ?? '';
check('illness div renders pre-line', illnessDiv.includes('whitespace-pre-line'), illnessDiv);
check('treatment div renders pre-line', treatmentDiv.includes('whitespace-pre-line'), treatmentDiv);

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
