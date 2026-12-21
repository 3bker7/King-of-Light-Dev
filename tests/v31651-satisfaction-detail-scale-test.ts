// V3.1651 — bare scale amounts inside the satisfaction/migration
// detail beside named twins: component scores («أكل 42 بوزن 35٪»
// while «الرضا دلوقتي 42 من 100» heads the same block), hunger
// cap in reason + detail («قافل الرضا عند 30» while needs.ts
// names «عند 30 من 100»), mood/comfort/arrears-max points
// («المزاج +2» / «أقصى 30» while the arrears part names
// «نقطة»), shrink/growth satisfaction thresholds («أقل من 35»
// / «اليوم 60 أو أكتر»), and household loyalty thresholds
// («ولاؤها أقل من 45» — loyalty is a 0..100 score, defection.ts).
// Name the scale/unit everywhere. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  satisfactionMigrationView,
  satisfactionReasons,
} from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1651, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31651-satisfaction-detail-scale-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const hungry = { ...s, hungerFlag: true };
const view = satisfactionMigrationView(hungry);
const text = view.linesAr.join('\n');

ok('component scores name scale',
  /أكل \d+ من 100 بوزن/.test(text) &&
  /وماء \d+ من 100 بوزن/.test(text) &&
  /وسكن \d+ من 100 بوزن/.test(text) &&
  /وحياة يومية \d+ من 100 بوزن/.test(text), text.split('\n').slice(0, 5).join(' | '));
ok('detail hunger cap names scale',
  text.includes('بيقفل الرضا عند 30 من 100 كحد أقصى'), text);
ok('mood and comfort name points',
  /على المزاج [+-]? ?-?\d+ نقطة/.test(text) &&
  /الاحتياجات \+\d+ نقطة/.test(text), text);
ok('arrears max names points',
  text.includes('أقصى 30 نقطة'), text);
ok('shrink threshold names scale',
  text.includes('أقل من 35 من 100') && text.includes('بينقص السكان 2 مواطنين'), text);
ok('growth threshold names scale',
  text.includes('اليوم 60 من 100 أو أكتر'), text);
ok('loyalty thresholds name scale',
  text.includes('ولاؤها أقل من 45 من 100') &&
  text.includes('ولو 55 من 100 أو أكتر') &&
  text.includes('ولو 70 من 100 أو أكتر'), text);

const hunger = satisfactionReasons(hungry).find((r) => r.id === 'hunger');
ok('hunger reason cap names scale',
  hunger?.reasonAr ===
    'الجوع قافل الرضا عند 30 من 100 كحد أقصى لحد ما\nالأكل يوصل للناس.',
  hunger?.reasonAr);

for (const line of view.linesAr) {
  if (words(line) >= 12) ok('detail line under 12 words', false, line);
}
ok('detail lines under 12 words', true);

let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
