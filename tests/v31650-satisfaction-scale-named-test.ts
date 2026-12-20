// V3.1650 — bare satisfaction/reputation scale amounts beside
// named twins: advisor cause («رضا الشعب 42: ... 30/100» — the
// satisfaction itself has no scale), advisor peak/content lines
// («في قمته (92)» / «الشعب راضٍ (80)»), TopBar stars title
// («السمعة 63»), stars aspect details («السكان 16، والرضا 42»
// and «من سمعة 63 فوق بداية 50» while the trust view names
// «السمعة دلوقتي 63 من 100»), and hunger-cap lines («بيحد
// الرضا عند 50» while hudDetails names the same cap beside
// «الرضا دلوقتي 42 من 100»). Name the 0..100 scale everywhere.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { kingdomStars } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1650, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31650-satisfaction-scale-named-test.ts'"));

const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor cause satisfaction names scale',
  advisorSrc.includes('رضا الشعب ${input.satisfaction} من 100:'));
ok('advisor peak satisfaction names scale',
  advisorSrc.includes('رضا الشعب في قمته (${input.satisfaction} من 100)'));
ok('advisor content satisfaction names scale',
  advisorSrc.includes('الشعب راضٍ (${input.satisfaction} من 100)'));

const topBarSrc = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('topbar title reputation names scale',
  topBarSrc.includes('(السمعة ${roundedRep} من 100)'));

const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const stars = kingdomStars(s);
const people = stars.aspects.find((a) => a.id === 'people');
ok('stars people detail names satisfaction scale',
  !!people && /والرضا \d+ من 100/.test(people.detailAr), people?.detailAr);
const stability = stars.aspects.find((a) => a.id === 'stability');
ok('stars stability detail names reputation scale',
  !!stability && /من سمعة \d+ من 100/.test(stability.detailAr),
  stability?.detailAr);
for (const a of stars.aspects) {
  for (const line of a.detailAr.split('\n')) {
    if (words(line) >= 12) ok(`aspect line under 12 words (${a.id})`, false, line);
  }
}
ok('aspect lines under 12 words', true);

const needsSrc = readFileSync('src/game/needs.ts', 'utf8');
ok('hunger cap lines name scale',
  !needsSrc.includes('عند ${HUNGER_SATISFACTION_CAP}`') &&
  !needsSrc.includes('عند ${HUNGER_SATISFACTION_CAP} لحد') &&
  !needsSrc.includes('عند ${HUNGER_SATISFACTION_CAP} .') &&
  needsSrc.includes('عند ${HUNGER_SATISFACTION_CAP} من 100'));

let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
