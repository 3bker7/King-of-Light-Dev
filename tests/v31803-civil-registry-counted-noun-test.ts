// V3.1803 — civil registry view printed bare counts with no counted
// noun: «العمل: 2 بيشتغلوا», «و2 شغلهم واقف», «كبار السن (2)»,
// «2 بلا سكن», origin counts and the stored/living warning all
// bare, while sibling lines name citizensCountAr. Display only.
import { readFileSync } from 'node:fs';
import { citizensCountAr, workersCountAr, workingVerbAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { civilRegistryView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1803, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31803-civil-registry-counted-noun-test.ts'"));

ok('two citizens dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('eleven citizens singular', citizensCountAr(11) === '11 مواطنًا', citizensCountAr(11));
ok('two workers dual', workersCountAr(2) === '2 عاملان', workersCountAr(2));
ok('three workers plural', workersCountAr(3) === '3 عمال', workersCountAr(3));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
const view = civilRegistryView(state);
const text = view.linesAr.join('\n');
ok('working count named', text.includes(`العمل: ${workersCountAr(view.workers)} ${workingVerbAr(view.workers)}`), text);
ok('pensioners count named', text.includes(`(${citizensCountAr(view.pensioners)})`), text);
ok('origin born-here named',
  text.includes(`${citizensCountAr(view.originBornHere)} من مواليد مملكتنا`), text);
ok('origin empire named',
  text.includes(`${citizensCountAr(view.originEmpire)} من الإمبراطورية`), text);
ok('origin total named',
  text.includes(`مجموعهم ${citizensCountAr(view.living)}`), text);
if (view.homeless > 0) {
  ok('homeless count named',
    text.includes(`${citizensCountAr(view.homeless)} بلا سكن`), text);
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
const registry = src.slice(src.indexOf('export function civilRegistryView'));
ok('no bare working count', !registry.includes('${workingCount} بيشتغلوا'));
ok('no bare stopped count', !registry.includes('${stoppedCount} شغلهم'));
ok('no bare pensioners count', !registry.includes('(${pensioners})'));
ok('no bare homeless count', !registry.includes('${homeless} بلا سكن'));
ok('no bare origin counts',
  !registry.includes('${originCounts.bornHere} من')
  && !registry.includes('${originCounts.empire} من')
  && !registry.includes('${originCounts.total} وهو'));
ok('no bare stored/living warning',
  !registry.includes('(${state.population})') && !registry.includes('(${living})'));

for (const line of view.linesAr) {
  for (const part of line.split('\n')) {
    ok('line under 12 words', words(part) < 12, part);
  }
}

for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
