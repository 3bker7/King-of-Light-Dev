// V3.1807 — civil-registry panel headings printed family/citizen
// counts bare («الأسر (2)», «أسماء الناس (11)») and the family row
// used a fixed plural («2 أفراد», «11 أفراد»), while sibling
// registry lines name the counted noun. Display only.
import { readFileSync } from 'node:fs';
import {
  citizensCountAr,
  familiesCountAr,
  individualsCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1807, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31807-registry-panel-counted-noun-test.ts'"));

ok('one family singular', familiesCountAr(1) === '1 أسرة', familiesCountAr(1));
ok('two families dual', familiesCountAr(2) === '2 أسرتان', familiesCountAr(2));
ok('three families plural', familiesCountAr(3) === '3 أسر', familiesCountAr(3));
ok('eleven families singular accusative',
  familiesCountAr(11) === '11 أسرة', familiesCountAr(11));
ok('two citizens dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('eleven citizens singular accusative',
  citizensCountAr(11) === '11 مواطنًا', citizensCountAr(11));
ok('one individual singular', individualsCountAr(1) === '1 فرد', individualsCountAr(1));
ok('two individuals dual', individualsCountAr(2) === '2 فردان', individualsCountAr(2));
ok('three individuals plural', individualsCountAr(3) === '3 أفراد', individualsCountAr(3));
ok('eleven individuals singular accusative',
  individualsCountAr(11) === '11 فردًا', individualsCountAr(11));

const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
ok('families heading named',
  src.includes('familiesCountAr(families.length)'));
ok('citizens heading named',
  src.includes('citizensCountAr(shown.length)'));
ok('family members named',
  src.includes('individualsCountAr(family.members.length)'));
ok('no bare families heading', !src.includes('الأسر (${families.length})'));
ok('no bare citizens heading', !src.includes('أسماء الناس (${shown.length})'));
ok('no fixed members plural',
  !src.includes("family.members.length === 1 ? 'فرد' : 'أفراد'"));

for (const line of [
  `السجل المدني — الأسرة (${familiesCountAr(11)})`,
  `السجل المدني — أسماء الناس (${citizensCountAr(11)})`,
  `أسرة محمد — ${individualsCountAr(11)}`,
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
