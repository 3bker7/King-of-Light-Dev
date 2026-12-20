// V3.1367 — the satisfaction food reason advised building a
// new food shop even when a staffed shop stood with an empty
// shelf (advisor law V3.1327: a staffed empty shop sells
// nobody and is filled, not replaced). The reason now names
// the empty shelf and routes to that shop.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1367, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31367-food-reason-empty-shop-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const shopCube = base.cubes.find(
  (c: any) => c.owner === 'player' &&
    (c.themeId === 'shop' || c.secondThemeId === 'shop'));
ok('founding kingdom has a shop', !!shopCube);
const shopSlot = shopCube.themeId === 'shop' ? 0 : 1;
const shopKey = `${shopCube.id}:${shopSlot}`;

// Staffed founding shop, shelf emptied, food score low.
const view = (opts: { stores?: any; food?: number }) => {
  const state: any = {
    ...base,
    needs: { ...base.needs, food: opts.food ?? 0 },
    chains: { ...base.chains, stores: opts.stores },
  };
  return satisfactionReasons(state).find((r: any) => r.id === 'food');
};

const empty = view({ stores: { [shopKey]: {} } });
ok('empty staffed shop advice names the empty shelf',
  (empty?.adviceAr ?? '').includes('فاضي'), empty?.adviceAr ?? '');
ok('empty staffed shop advice does not say build a shop',
  !(empty?.adviceAr ?? '').includes('ابنِ محل'), empty?.adviceAr ?? '');
ok('empty staffed shop fix opens a food point, not build',
  empty?.fix?.kind === 'cube', JSON.stringify(empty?.fix));

const clothesOnly = view({ stores: { [shopKey]: { clothes: 9 } } });
ok('clothes on the shelf are not food',
  (clothesOnly?.adviceAr ?? '').includes('فاضي'),
  clothesOnly?.adviceAr ?? '');

const bakeryCube = base.cubes.find(
  (c: any) => c.owner === 'player' &&
    (c.themeId === 'bakery' || c.secondThemeId === 'bakery'));
const bakeryKey = bakeryCube
  ? `${bakeryCube.id}:${bakeryCube.themeId === 'bakery' ? 0 : 1}` : shopKey;
const stocked = view({
  stores: { [shopKey]: { bread: 50 }, [bakeryKey]: { bread: 50 } },
});
ok('stocked shelf keeps the old advice',
  !(stocked?.adviceAr ?? '').includes('فاضي'), stocked?.adviceAr ?? '');

const unknown = view({ stores: undefined });
ok('absent shelf data keeps the old advice',
  !(unknown?.adviceAr ?? '').includes('فاضي'), unknown?.adviceAr ?? '');

const fed = view({ stores: { [shopKey]: {} }, food: 100 });
ok('full food score does not nag about the shelf',
  !(fed?.adviceAr ?? '').includes('فاضي'), fed?.adviceAr ?? '');

for (const line of [empty?.adviceAr ?? '', stocked?.adviceAr ?? '',
  unknown?.adviceAr ?? '', fed?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31367 ok ${pass}/${pass}`);
if (fail) process.exit(1);
