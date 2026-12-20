// V3.1658 — household loyalty and reputation are 0..100 scales
// (hudDetails names loyalty thresholds «من 100», trust face names
// «السمعة دلوقتي … من 100»), but the defection alert, the citizen
// card loyalty/mood rows, and the village-join reputation lines
// printed bare numbers. Name «من 100» / «نقطة». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createDefectionBook, defectionAdvisorLines } from '../src/game/defection';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1658, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31658-loyalty-reputation-scale-test.ts'"));

// Defection alert names the loyalty scale.
const book = createDefectionBook();
book.households[7] = {
  stage: 2, score: 38, reasonsAr: ['جوع الأسرة'],
  readySinceMonth: null, lastMonth: 3,
};
const lines = defectionAdvisorLines(book, [], false);
ok('alert produced', lines.length === 1, `${lines.length}`);
ok('alert loyalty names scale',
  lines[0]?.textAr.includes('ولاؤها\n38 من 100') ?? false,
  lines[0]?.textAr ?? '');
ok('alert lines under 12 words',
  (lines[0]?.textAr ?? '').split('\n').every((s) => words(s) < 12),
  lines[0]?.textAr ?? '');

// Village-join reputation lines name the scale.
ok('village desc reputation names scale',
  STRINGS.inspector.villageDesc.includes('السمعة 55 من 100'),
  STRINGS.inspector.villageDesc);
ok('village need reputation names scale',
  STRINGS.inspector.villageNeedRep.includes('إلى 55 من 100'),
  STRINGS.inspector.villageNeedRep);
ok('village lines under 12 words',
  [STRINGS.inspector.villageDesc, STRINGS.inspector.villageNeedRep]
    .every((t) => t.split('\n').every((s) => words(s) < 12)));

// Citizen card loyalty/mood rows name scale/points (source pin:
// the card is JSX, rendered values come from these expressions).
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card loyalty names scale',
  card.includes('({defectionView.score} من 100)'));
ok('card mood names points',
  /moodValue > 0 \? `\+\$\{moodValue\} نقطة` : `\$\{moodValue\} نقطة`/.test(card));

// Stars detail village reputation threshold names the scale.
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('hud village reputation names scale',
  hud.includes('انضمام القرى محتاج سمعة 55 من 100'));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
