// V3.1913 — the advisor disease-death line printed a bare count
// («وفيات مرض الشهر الماضي 3 — …») with no counted noun, while
// sibling advisor lines name the counted noun (thefts, patients,
// citizens). Name the citizens who died. Display only; no death,
// remedy or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { advisorBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1913, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31913-advisor-disease-deaths-count-test.ts'"));

const deathLine = (deaths: number) => {
  const s = createFreshGameState();
  s.lastMonthStats = { ...s.lastMonthStats, diseaseDeaths: deaths };
  return advisorBriefing(s).lines.map((l) => l.textAr)
    .find((t) => t.includes('بالمرض') || t.includes('وفيات مرض'));
};

const one = deathLine(1);
ok('one death line present', !!one, 'missing');
ok('one death named', !!one && one.includes('مات بالمرض الشهر الماضي 1 مواطن'), one);
const two = deathLine(2);
ok('dual deaths named', !!two && two.includes('مات بالمرض الشهر الماضي 2 مواطنان'), two);
const three = deathLine(3);
ok('few deaths named', !!three && three.includes('مات بالمرض الشهر الماضي 3 مواطنين'), three);
const many = deathLine(11);
ok('many deaths named', !!many && many.includes('مات بالمرض الشهر الماضي 11 مواطنًا'), many);
for (const text of [one, two, three, many]) {
  ok('no bare death count', !!text && !/الماضي \d+ —/.test(text), text);
  ok('remedy still named', !!text && text.includes('العيادة والدواء والطبيب'), text);
  for (const line of (text ?? '').split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare disease-death template',
  !src.includes('وفيات مرض الشهر الماضي ${stats.diseaseDeaths}'));
ok('deaths named via citizensCountAr',
  src.includes('مات بالمرض الشهر الماضي ${citizensCountAr(stats.diseaseDeaths ?? 0)}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31913 OK ${pass}/${pass}` : `v31913 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
