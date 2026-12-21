// V3.1887 — chain intro recipe lines printed bare counts and bare
// cycle denominators («2 لحم/120 ثانية؛ بقر: 2 ← 3/240»,
// «2 أداة/120؛ نجار: 2 خشب ← 1/100», «أجر 10») while sibling
// counted faces name the unit. Now every recipe count names its
// unit and every cycle names its seconds. Display only; the
// recipe numbers themselves are unchanged (constants.ts specs).
import { readFileSync } from 'node:fs';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1887, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31887-chain-recipe-units-test.ts'"));

const card = (id: string) => CHAIN_INTRO_CARDS.find((c) => c.id === id);
const wants: Array<[string, string[]]> = [
  ['mill', ['2 وحدتان قمح', '2 وحدتان دقيق']],
  ['clothing_chain', ['2 وحدتان قطن أو كتان', '2 وحدتان قماش', '2 وحدتان ملابس']],
  ['flax', ['أجر كل عامل 10 ذهب شهريًا', '1 وحدة مياه', '3 وحدات كتان', '75 ثانية']],
  ['cafe_drinks', ['45 ثانية', '1 وحدة خضروات', '1 وحدة مياه', '2 وحدتان مشروب']],
  ['restaurant_meals', ['60 ثانية', '1 وحدة خبز', '1 وحدة لحم', '1 وحدة مياه', '2 وحدتان وجبة']],
  ['pasture_meat', ['1 وحدة خضروات', '2 وحدتان لحم', '120 ثانية',
    '2 وحدتان خضروات', '3 وحدات لحم', '240 ثانية']],
  ['tool_craft', ['1 وحدة حديد', '2 وحدتان أدوات', '120 ثانية',
    '2 وحدتان خشب', '1 وحدة أدوات', '100 ثانية']],
];
for (const [id, parts] of wants) {
  const c = card(id);
  ok(`card ${id} exists`, !!c);
  if (!c) continue;
  for (const part of parts) {
    ok(`${id} help names ${part}`, c.helpAr.includes(part), c.helpAr);
  }
  ok(`${id} help has no bare slash ratio`, !/\d\/\d/.test(c.helpAr), c.helpAr);
  for (const line of c.helpAr.split('\n')) {
    ok(`${id} line under 12 words: ${line}`, words(line) < 12, String(words(line)));
  }
}

const chains = readFileSync('src/game/chains.ts', 'utf8');
for (const bare of ['2 لحم/120', '3/240', '2 أداة/120', '1/100',
  '2 قمح ←', 'أجر 10:', '1 خضروات+1', '1 خبز+1']) {
  ok(`no bare recipe face ${bare}`, !chains.includes(bare));
}
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector help renders line breaks',
  inspector.includes('className="text-[#4F3F2B] whitespace-pre-line">{introCard.helpAr}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
