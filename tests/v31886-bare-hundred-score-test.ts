// V3.1886 — score faces printed a bare «/100» ratio («رضاه 72/100»,
// «درجة الغذاء 40/100») while sibling scale faces name the scale
// («رضا الشعب 72 من 100» in the same advisor line). Now every
// player score face reads «X من 100». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1886, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31886-bare-hundred-score-test.ts'"));

const faces: Array<[string, string[]]> = [
  ['src/game/advisor.ts', [
    '${worst.score} من 100',
    'درجته ${needs.food} من 100',
    'درجته ${needs.water} من 100',
  ]],
  ['src/components/CitizenCard.tsx', [
    '{satisfactionView.personalScore} من 100',
    '))} من 100',
    '{healthView.bandAr} — {healthView.score} من 100',
  ]],
  ['src/components/HudDetailsPanel.tsx', ['{r.score} من 100']],
  ['src/components/WorldMapOverlay.tsx', ['{selectedKingdom.reputation} من 100']],
];
for (const [file, wants] of faces) {
  const src = readFileSync(file, 'utf8');
  ok(`no bare /100 in ${file}`, !src.includes('/100'));
  for (const want of wants) {
    ok(`${file} has ${want}`, src.includes(want));
  }
}
for (const line of [
  'رضا الشعب 72 من 100: الغذاء 40 من 100',
  'الغذاء لا يكفي حالياً (درجته 40 من 100) — ابنِ مزرعة',
  'الماء شحيح حالياً (درجته 40 من 100) — ابنِ بئراً',
  'الغذاء قليل (درجته 40 من 100) — مصدر واقف صيانة، ادفعها',
  'رضاه 72 من 100',
]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, String(words(line)));
}

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
