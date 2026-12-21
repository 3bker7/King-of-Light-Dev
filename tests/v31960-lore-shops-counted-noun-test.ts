// V3.1960 — the chapter-3 lore page printed both shop counters
// bare: «محلات مملكتك 2، منها خاصة 1», on a line already over
// the 12-word face law, while sibling shop faces name the
// counted noun through shopsCountAr (V3.1689). Both counters
// now name it and the page splits under 12 words a line.
// Display only; no shop, story or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveLoreChapters } from '../src/game/ingobiaLore';
import { shopsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1960, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31960-lore-shops-counted-noun-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const pg = { level: 3, chosen: null, deferred: false, history: [], completed: 0 };
const pageText = (shops: number, priv: number): string => {
  const cubes = base.cubes.map((c, i) => i < shops
    ? { ...c, themeId: 'shop' as never, secondThemeId: null,
        privateOwnerId: i < priv ? 7 : undefined }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: undefined });
  const ch = deriveLoreChapters({ ...base, cubes, personalGoal: pg } as never);
  return ch[2].pages[2].textAr;
};

const two = pageText(2, 1);
ok('two shops named', two.includes('محلات مملكتك: محلان') && !two.includes('2 محلان'), two);
ok('one private shop named', two.includes('الخاصة منها: 1 محل'), two);
const eleven = pageText(11, 3);
ok('eleven shops named', eleven.includes('محلات مملكتك: 11 محلًا'), eleven);
ok('three private shops named', eleven.includes('الخاصة منها: 3 محلات'), eleven);
const zero = pageText(0, 0);
ok('zero shops declared', zero.includes('محلات مملكتك: 0 محل'), zero);
ok('helper forms pinned',
  shopsCountAr(0) === '0 محل' && shopsCountAr(2) === 'محلان'
  && shopsCountAr(3) === '3 محلات' && shopsCountAr(11) === '11 محلًا');
for (const [name, text] of [['two', two], ['eleven', eleven], ['zero', zero]] as const) {
  ok(`${name} lines under 12 words`,
    text.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), text);
}

const src = readFileSync('src/game/ingobiaLore.ts', 'utf8');
ok('source uses shopsCountAr', src.includes('shopsCountAr(shops.length)')
  && src.includes('shopsCountAr(privateShops)'));
ok('no bare shop counters left',
  !src.includes('محلات مملكتك ${shops.length}')
  && !src.includes('منها خاصة ${privateShops}'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31960 OK ${pass}/${pass}` : `v31960 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
