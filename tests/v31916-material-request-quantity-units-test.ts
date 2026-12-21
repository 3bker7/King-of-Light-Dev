// V3.1916 — material-request faces printed bare quantities with no
// unit: publish refusal («فاضي 2 والمطلوب 3»), fulfilment refusal
// («فاضي 2 والمطلوب 3») and fulfilment success («3 وصلت المخزن»),
// while sibling capacity faces name units via unitsCountAr. Name
// them. Display only; no request or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  publishMaterialRequest, tryFulfillFromPrivateStore,
} from '../src/game/materialRequests';
import { getStorageCapacityPerGood } from '../src/game/constants';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1916, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31916-material-request-quantity-units-test.ts'"));

const fresh = createFreshGameState(0, 11);
const cap = getStorageCapacityPerGood(fresh.cubes);

// Publish refusal: headroom 2, wanted 3 — both named in units.
const nearFull: GameState = {
  ...fresh, warehouse: { ...fresh.warehouse, glass: cap - 2 },
};
const refused = publishMaterialRequest(nearFull, 'market', 'glass', 3, 0);
ok('publish refused', !refused.ok, refused.messageAr);
ok('publish refusal names free units',
  refused.messageAr.includes('فاضي 2 وحدتان'), refused.messageAr);
ok('publish refusal names wanted units',
  refused.messageAr.includes('المطلوب 3 وحدات'), refused.messageAr);

// Fulfilment refusal: open request for 3, then warehouse fills to
// headroom 2 before private stock can settle it.
const opened = publishMaterialRequest(fresh, 'market', 'glass', 3, 0);
ok('request opened', opened.ok &&
  opened.state.materialRequests?.[0]?.status === 'open', opened.messageAr);
const filled: GameState = {
  ...opened.state,
  warehouse: { ...opened.state.warehouse, glass: cap - 2 },
};
const blocked = tryFulfillFromPrivateStore(
  filled, opened.state.materialRequests![0].id);
ok('fulfilment refused', !blocked.ok, blocked.messageAr);
ok('fulfilment refusal names free units',
  blocked.messageAr.includes('فاضي 2 وحدتان'), blocked.messageAr);
ok('fulfilment refusal names wanted units',
  blocked.messageAr.includes('المطلوب 3 وحدات'), blocked.messageAr);

// Fulfilment success from real private stock: 2 units named.
const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const owner = fresh.citizens[0];
const stocked: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) => c.id === cube.id
    ? { ...c, themeId: 'glass_furnace' as const, privateOwnerId: owner.id } : c),
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      [`${cube.id}:0`]: { ...fresh.chains.stores[`${cube.id}:0`], glass: 5 },
    },
  },
};
const done = publishMaterialRequest(stocked, 'market', 'glass', 2, 0);
ok('fulfilled from private stock', done.ok &&
  done.state.materialRequests?.[0]?.status === 'fulfilled', done.messageAr);
ok('success names delivered units',
  done.messageAr.includes('وصل المخزن: 2 وحدتان'), done.messageAr);
ok('no bare delivered count',
  !/\d+ وصلت المخزن/.test(done.messageAr), done.messageAr);

for (const msg of [refused.messageAr, blocked.messageAr, done.messageAr])
  for (const line of msg.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/materialRequests.ts', 'utf8');
ok('quantities named via unitsCountAr',
  src.includes('unitsCountAr(headroom)') &&
  src.includes('unitsCountAr(qty)') &&
  src.includes('unitsCountAr(request.quantity)'));
ok('no bare quantity templates',
  !src.includes('فاضي ${headroom}') &&
  !src.includes('المطلوب ${qty}') &&
  !src.includes('المطلوب ${request.quantity}') &&
  !src.includes('${request.quantity} وصلت'));

let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31916 OK ${pass}/${pass}` : `v31916 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
