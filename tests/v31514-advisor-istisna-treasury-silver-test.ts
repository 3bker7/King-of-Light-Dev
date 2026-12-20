// V3.1514 — the advisor istisna line printed whole treasury gold
// only («خزينتك 50»), hiding the treasury silver wallet, while the
// briefing input already carries treasurySilver and sibling lines
// name gold and silver. 99 silver must not vanish from the face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1514, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31514-advisor-istisna-treasury-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const istisnaLine = (over: any = {}) => {
  const s: any = {
    ...base,
    gold: 50,
    treasurySilver: 99,
    peoplesBank: { ...base.peoplesBank, gold: 5000 },
    constructionIstisna: { ...base.constructionIstisna, status: 'none' },
    ...over,
  };
  return advisorBriefing(s).lines.find((l: any) =>
    l.textAr.includes('استصناع') && l.textAr.includes('خزينتك'));
};

const mixed: any = istisnaLine();
ok('istisna line names treasury gold and silver',
  !!mixed && mixed.textAr.includes('خزينتك 50 ذهب و99 فضة'),
  mixed?.textAr);

const wholeOnly: any = istisnaLine({ treasurySilver: 0 });
ok('whole gold stays plain',
  !!wholeOnly && wholeOnly.textAr.includes('خزينتك 50 ذهب؛'),
  wholeOnly?.textAr);

for (const line of [mixed, wholeOnly]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31514 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
