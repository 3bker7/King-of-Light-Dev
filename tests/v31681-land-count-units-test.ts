// V3.1681 — land ownership counts printed bare («منهم 12 ملكك»,
// «جواهم 0 ملكية خاصة», «132 محايدة», «0 عند بنك الشعب») and the
// village-join progress/reputation dropped their day/100 scale,
// while neighbouring lines name «أرض» / «يوم». Name the unit and
// scale everywhere on the land face. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { independentVillagesCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1681, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31681-land-count-units-test.ts'"));

const fresh = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
const plain = fresh.cubes.find((c) => c.owner === 'neutral' && !c.isVillage)!;
const view = landOwnershipPricePurchaseView(fresh, plain.id);
const text = view.linesAr.join('\n');

ok('player plots name unit', text.includes(`${view.playerPlots} قطعة ملكك`), text);
ok('private plots name unit', text.includes(`${view.privatePlots} قطعة خاصة`), text);
ok('neutral plots name unit', text.includes(`${view.neutralPlots} قطعة محايدة`), text);
ok('village plots name unit', text.includes(independentVillagesCountAr(view.villagePlots)), text);
ok('bank plots name unit', text.includes(`${view.bankPlots} قطعة عند بنك الشعب`), text);

const village = fresh.cubes.find((c) => c.isVillage)!;
const villageView = landOwnershipPricePurchaseView(fresh, village.id);
const villageText = villageView.linesAr.join('\n');
ok('village reputation threshold names scale',
  villageText.includes('سمعتك 55 من 100 أو أكتر'), villageText);
ok('village progress names days',
  villageText.includes('تقدمها دلوقتي 0 يوم من 2 يومين'), villageText);
ok('village current reputation names scale',
  villageText.includes(`وسمعتك ${Math.floor(fresh.reputation)} من 100`), villageText);

ok('land lines under 12 words',
  [...view.linesAr, ...villageView.linesAr]
    .every((l) => l.split('\n').every((s) => words(s) < 12)),
  [...view.linesAr, ...villageView.linesAr].join(' | '));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31681 OK ${pass}/${pass}` : `v31681 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
