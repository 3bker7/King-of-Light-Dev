// V3.1946 — mosque total capacity printed a fixed «مصليًا» for
// every total: a degraded-only kingdom read «السعة كلها دلوقتي
// 0 مصليًا» and a 100+ total the fixed
// form also misreads, while the
// counted lines beside it follow countedNounAr (V3.1689).
// Capacity now names worshippers in the counted form; the real
// 24-per-mosque total keeps «24 مصليًا». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { worshippersCountAr } from '../src/game/countNounAr';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1946, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31946-mosque-capacity-worshippers-count-test.ts'"));

const src = readFileSync('src/game/mosqueView.ts', 'utf8');
ok('no fixed worshipper form left', !src.includes('} مصليًا'));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;

const degraded: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === mosque.id ? { ...c, degraded: true } : c),
};
const zeroText = mosquePrayerSatisfactionExistenceView(
  degraded, mosque.id, 0).linesAr.join('\n');
ok('zero capacity counted form',
  zeroText.includes('السعة كلها دلوقتي 0 مصلي.'), zeroText);
ok('zero capacity never fixed form',
  !zeroText.includes('0 مصليًا'), zeroText);

const oneText = mosquePrayerSatisfactionExistenceView(
  fresh, mosque.id, 0).linesAr.join('\n');
ok('one mosque keeps 24 worshippers form',
  oneText.includes('السعة 24 مصليًا لكل مسجد قائم.') &&
  oneText.includes('السعة كلها دلوقتي 24 مصليًا.'), oneText);

let added = 0;
const five: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => {
    if (added < 4 && c.id !== mosque.id && !c.themeId && !c.secondThemeId) {
      added++;
      return { ...c, owner: 'player' as const, themeId: 'mosque' as const };
    }
    return c;
  }),
};
const fiveView = mosquePrayerSatisfactionExistenceView(five, mosque.id, 0);
const fiveText = fiveView.linesAr.join('\n');
ok('five mosques capacity is 120', fiveView.capacity === 120,
  String(fiveView.capacity));
ok('120 capacity keeps accusative form',
  fiveText.includes('السعة كلها دلوقتي 120 مصليًا.'), fiveText);
ok('worshipper forms 0/1/2/3/11/100',
  worshippersCountAr(0) === '0 مصلي' &&
  worshippersCountAr(1) === '1 مصلي' &&
  worshippersCountAr(2) === '2 مصليان' &&
  worshippersCountAr(3) === '3 مصلين' &&
  worshippersCountAr(11) === '11 مصليًا' &&
  worshippersCountAr(100) === '100 مصلي',
  [0,1,2,3,11,100].map(worshippersCountAr).join(' / '));
ok('every line under 12 words',
  fiveView.linesAr.every((l) => words(l) < 12),
  fiveView.linesAr.filter((l) => words(l) >= 12).join(' | '));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31946 OK ${pass}/${pass}` : `v31946 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
