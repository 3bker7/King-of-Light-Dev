// V3.1907 — the blocked shipment-cancel toast said «الموجود فيه
// والجاي في الطريق» but printed only the other inbound claims'
// weight, ignoring the stock already on the shelf (and named no
// litres while capacity named both). The return-room check itself
// uses used + others + load, so the face understated why there is
// no room. Name the true occupied weight/volume via oneDecimalAr.
// Display only; no capacity or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { cancelReplenishmentJob, createEmptyChainState } from '../src/game/chains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1907, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31907-cancel-return-occupied-test.ts'"));

const empty = {
  seeds: 0, wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
  clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
  fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0,
};
const job = {
  id: 1, resource: 'bread' as const, amount: 4, fromKey: '1:0', toKey: '2:0',
  fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5,
  carrierCitizenId: 7, pathCells: 4, requestId: 'r1',
};
// Shelf: 84 bread = 21kg / 75.6L. Other inbound: 4 bread = 1kg /
// 3.6L. This load: 4 bread. Volume 75.6+3.6+3.6 > 80L, so the
// return is blocked; occupied truth is 22kg / 79.2L, not 1kg.
const blocked = createEmptyChainState();
blocked.stores['1:0'] = { ...empty, bread: 84 };
blocked.jobs = [
  { ...job, phase: 'to_dest' as const },
  { ...job, id: 2, toKey: '1:0', toCubeId: 1, phase: 'to_dest' as const },
];
const held = cancelReplenishmentJob(blocked, 1);
ok('return blocked honestly', held.ok && held.blocked
  && held.chains.jobs[0].phase === 'return_blocked', held.reasonAr);
ok('occupied names used plus inbound kg and litres',
  held.reasonAr.includes('الموجود والجاي في الطريق 22 كيلو/79.2 لتر'),
  held.reasonAr);
ok('no inbound-only understatement',
  !held.reasonAr.includes('(1 كيلو)') && !held.reasonAr.includes('(1.0 كيلو)'),
  held.reasonAr);
ok('capacity named both units',
  held.reasonAr.includes('مخزن صاحبها سعته 40 كيلو/80 لتر'),
  held.reasonAr);
for (const line of held.reasonAr.split('\n'))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('occupied derived from used plus others',
  chains.includes('used.weightGrams + others.weightGrams')
  && chains.includes('used.volumeMl + others.volumeMl'));
ok('no raw capacity division on face',
  !chains.includes('${capacity.weightGrams / 1000} كيلو'));

// 60 ticks stay sound.
const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
let t = state;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31907 OK ${pass}/${pass}` : `v31907 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
