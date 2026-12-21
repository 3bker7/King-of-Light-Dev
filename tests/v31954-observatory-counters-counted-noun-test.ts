// V3.1954 — the advisor observatory lines printed three counters
// bare: «مشاريع خاصة قائمة: 2», «طلبات استثمار معلقة: 3» and the
// defection-risk ratio «انشقاق: 2 من 3», while sibling counted
// faces name their noun through the countedNounAr family (V3.1689).
// The counters now name projects/requests/families, with the
// oblique dual after «من». Display only; no measurement or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { measureKingdom, policyChain } from '../src/game/integrationAudit';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1954, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31954-observatory-counters-counted-noun-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const m = measureKingdom(s as never);
const joined = m.linesAr.join('\n');
ok('private projects counted',
  /مشاريع خاصة قائمة: \d+ (مشروع|مشروعان|مشاريع|مشروعًا)/.test(joined), joined);
ok('pending requests counted',
  /طلبات استثمار معلقة: \d+ (طلب|طلبان|طلبات|طلبًا)/.test(joined), joined);
ok('defection families counted both sides',
  /انشقاق: \d+ (أسرة|أسرتان|أسر) من \d+ (أسرة|أسرتين|أسر)/.test(joined), joined);
ok('no bare project counter left',
  !/مشاريع خاصة قائمة: \d+ ·/.test(joined), joined);

const chain = policyChain(s as never);
ok('policy chain families counted',
  /انشقاق\n\d+ (أسرة|أسرتان|أسر) من \d+ (أسرة|أسرتين|أسر)\./.test(chain.lineAr),
  chain.lineAr);

for (const line of [...m.linesAr, chain.lineAr]) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part.slice(0, 24)}`,
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

const src = readFileSync('src/game/integrationAudit.ts', 'utf8');
ok('source names projects', src.includes('projectsCountAr(m.privateProjects)'));
ok('source names requests', src.includes('requestsCountAr(m.pendingInvestmentRequests)'));
ok('source names families', src.includes('familiesCountAr(m.defectionRiskHouseholds)'));
ok('source oblique families after min',
  src.includes('familiesObjectCountAr(m.households)'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31954 OK ${pass}/${pass}` : `v31954 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
