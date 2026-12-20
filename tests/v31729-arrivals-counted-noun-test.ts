// V3.1729 — arrival-camp faces printed one fixed counted form
// and verb for every count: advisor «3 قادم ينتظر» and daily
// «قادمون 1 ينتظرون», province/monthly/save «3 قادم في
// الطريق», while the counted noun 3-10 takes the plural, 2
// the dual, and the verb agrees. Now via countedNounAr
// («3 قادمين ينتظرون», «2 قادمان ينتظران», «11 قادمًا
// ينتظرون»). Display only; remedy link on «بيوتًا» kept.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { briefingLineRemedies } from '../src/game/remedies';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1729, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31729-arrivals-counted-noun-test.ts'"));

const waiting = (countNoun as Record<string, unknown>)
  .newcomersWaitingCountAr as ((n: number) => string) | undefined;
ok('waiting helper exists', typeof waiting === 'function');
ok('waiting 1/2/3/11 forms',
  typeof waiting === 'function'
  && waiting(1) === '1 قادم ينتظر'
  && waiting(2) === '2 قادمان ينتظران'
  && waiting(3) === '3 قادمين ينتظرون'
  && waiting(11) === '11 قادمًا ينتظرون',
  typeof waiting === 'function'
    ? [1, 2, 3, 11].map((n) => waiting(n)).join(' | ') : 'missing');
ok('newcomers 2/3/11 forms',
  countNoun.newcomersCountAr(2) === '2 قادمان'
  && countNoun.newcomersCountAr(3) === '3 قادمين'
  && countNoun.newcomersCountAr(11) === '11 قادمًا');

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor monthly counted waiting',
  advisor.includes('newcomersWaitingCountAr(pendingArrivals)'));
ok('advisor daily counted waiting',
  advisor.includes('newcomersWaitingCountAr(input.pendingArrivals)'));
ok('no fixed advisor arrival forms',
  !advisor.includes('${pendingArrivals} قادم ينتظر')
  && !advisor.includes('${pendingArrivals} ينتظر —')
  && !advisor.includes('قادمون ${input.pendingArrivals} ينتظرون'));

const province = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('province counted arrivals',
  province.includes('newcomersCountAr(state.pendingArrivals)')
  && !province.includes('{state.pendingArrivals} قادم في الطريق'));
for (const file of ['src/game/monthlyProcessor.ts', 'src/game/save.ts']) {
  const src = readFileSync(file, 'utf8');
  ok(`${file} counted camp-full event`,
    src.includes('newcomersCountAr(nextPendingArrivals)')
    && !src.includes('${nextPendingArrivals} قادم في الطريق'));
}

// The daily homes line keeps its remedy link at every count:
// «بيوتًا» itself is the named remedy, verb form aside.
for (const n of [1, 3]) {
  const line = {
    severity: 'medium',
    textAr: typeof waiting === 'function'
      ? `${waiting(n)} بيوتًا، ومفيش معاد مضمون.`
      : `قادمون ${n} ينتظرون بيوتًا، ومفيش معاد مضمون.`,
    action: { type: 'arm_theme', themeId: 'house' },
  } as never;
  ok(`remedy link kept at ${n}`,
    briefingLineRemedies(line).some((r) => r.labelAr === 'بيوتًا'),
    JSON.stringify(briefingLineRemedies(line)));
}

ok('arrival lines under 12 words',
  typeof waiting === 'function'
  && words(`مخيم الوصول ممتلئ — ${waiting(3)}، ومفيش معاد مضمون`) < 12
  && words(`${waiting(3)} بيوتًا، ومفيش معاد مضمون.`) < 12
  && words(`مخيم الوصول: ${waiting(3)} — بيت واقف صيانة، ادفعها.`) < 12);

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
