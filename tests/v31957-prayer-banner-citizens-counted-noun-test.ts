// V3.1957 — the prayer banner attendance line printed the
// attendee count bare: «توجّه 2 من المواطنين إلى المسجد»,
// while sibling citizen counts name their counted noun through
// the countedNounAr family (V3.1689). The line now names the
// citizens, dual included («2 مواطنان»). Display only; prayer
// attendance selection and no frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizensCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1957, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31957-prayer-banner-citizens-counted-noun-test.ts'"));

ok('one citizen', citizensCountAr(1) === '1 مواطن', citizensCountAr(1));
ok('two citizens dual', citizensCountAr(2) === '2 مواطنان', citizensCountAr(2));
ok('three citizens plural', citizensCountAr(3) === '3 مواطنين', citizensCountAr(3));
ok('eleven citizens', citizensCountAr(11) === '11 مواطنًا', citizensCountAr(11));

const line = `توجّه ${citizensCountAr(2)} إلى المسجد`;
ok('attendance line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);

const src = readFileSync('src/components/PrayerBanner.tsx', 'utf8');
ok('source names attendee count', src.includes('citizensCountAr(banner.selectedCount)'));
ok('no bare attendee count left',
  !src.includes('توجّه {banner.selectedCount} من المواطنين'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31957 OK ${pass}/${pass}` : `v31957 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
