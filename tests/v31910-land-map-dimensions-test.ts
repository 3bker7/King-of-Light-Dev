// V3.1910 — the land face printed the kingdom map dimensions as
// bare numbers («خريطة المملكة 12 ×12 = 144 أرضًا»): the total names
// its unit but neither side does. Name both sides via landsCountAr.
// Display only; no map size or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { GRID_SIZE } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1910, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31910-land-map-dimensions-test.ts'"));

ok('grid size pinned', GRID_SIZE === 12, String(GRID_SIZE));
const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = landOwnershipPricePurchaseView(fresh, fresh.cubes[0].id);
const text = view.linesAr.join('\n');
ok('both dimensions named',
  text.includes('خريطة المملكة 12 أرضًا × 12 أرضًا = 144 أرضًا'), text);
ok('no bare dimensions', !text.includes('12 ×12'), text);
for (const line of text.split('\n'))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/landView.ts', 'utf8');
ok('no bare dimension template',
  !src.includes('خريطة المملكة ${GRID_SIZE} ×${GRID_SIZE}'));
ok('dimensions via landsCountAr',
  src.includes('خريطة المملكة ${landsCountAr(GRID_SIZE)} × ${landsCountAr(GRID_SIZE)}'));

// 60 ticks stay sound.
let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31910 OK ${pass}/${pass}` : `v31910 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
