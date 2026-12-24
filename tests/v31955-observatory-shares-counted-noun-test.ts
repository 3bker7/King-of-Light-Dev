// V3.1955 — the advisor observatory share lines printed bare
// numerator/denominator with a fixed singular noun dangling after
// the parenthesis: «الفقر: 50٪ (2 من 4) أسرة», «الأغنياء: 50٪
// (2 من 4) مواطن», «البطالة: 50٪ (2 من 4) بالغ», and the empty
// denominator read «غير مقاس (لا مقام) أسرة». Both sides now name
// their counted noun through the countedNounAr family (V3.1689),
// oblique dual after «من», and the unmeasured share declares
// itself with no dangling noun. Display only; no share,
// measurement or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { measureKingdom } from '../src/game/integrationAudit';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1955, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31955-observatory-shares-counted-noun-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const m = measureKingdom(s as never);
const joined = m.linesAr.join('\n');
ok('poverty families counted both sides',
  /الفقر: (غير مقاس \(لا مقام\)|\d+٪ \(\d+ (أسرة|أسرتان|أسر) من \d+ (أسرة|أسرتين|أسر)\))/.test(joined), joined);
ok('rich citizens counted both sides',
  /الأغنياء: (غير مقاس \(لا مقام\)|\d+٪ \(\d+ (مواطن|مواطنان|مواطنين|مواطنًا) من \d+ (مواطن|مواطنين|مواطنًا)\))/.test(joined), joined);
ok('unemployment working-age counted both sides',
  /البطالة: (غير مقاس \(لا مقام\)|\d+٪ \(\d+ (مواطن|مواطنان|مواطنين|مواطنًا) من \d+ (مواطن|مواطنين|مواطنًا) من سن الشغل\))/.test(joined), joined);
ok('no bare share ratio left',
  !/\(\d+ من \d+\)/.test(joined), joined);
ok('no dangling singular after parenthesis',
  !/\) (أسرة|مواطن|بالغ)(\n|$)/.test(joined), joined);

for (const line of m.linesAr) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part.slice(0, 24)}`,
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

const src = readFileSync('src/game/integrationAudit.ts', 'utf8');
ok('source names families share',
  src.includes('pct(m.poverty, familiesCountAr, familiesObjectCountAr)'));
ok('source names citizens share',
  src.includes('pct(m.rich, citizensCountAr, citizensObjectCountAr)'));
ok('source names working-age share',
  src.includes('citizensObjectCountAr(m.unemployment.denominator)'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31955 OK ${pass}/${pass}` : `v31955 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
