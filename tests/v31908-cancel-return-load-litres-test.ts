// V3.1908 — the blocked shipment-cancel toast named capacity and
// occupied in kg AND litres (V3.1907), but the load itself in kg
// only: «مش سايبين مكان للحمل 1 كيلو.» The return-room check blocks
// on volume too, so a volume-blocked return hid the load's litres —
// the very reason there is no room. Name both via oneDecimalAr from
// the stamp's reserved volume. Display only; no capacity or
// frozen-economy number changed.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1908, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31908-cancel-return-load-litres-test.ts'"));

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
// Shelf 84 bread (21kg/75.6L) + other inbound 4 bread (1kg/3.6L);
// this load 4 bread = 1kg/3.6L. Volume 75.6+3.6+3.6 > 80L blocks
// the return — the load's litres are the blocking fact.
const blocked = createEmptyChainState();
blocked.stores['1:0'] = { ...empty, bread: 84 };
blocked.jobs = [
  { ...job, phase: 'to_dest' as const },
  { ...job, id: 2, toKey: '1:0', toCubeId: 1, phase: 'to_dest' as const },
];
const held = cancelReplenishmentJob(blocked, 1);
ok('return blocked honestly', held.ok && held.blocked
  && held.chains.jobs[0].phase === 'return_blocked', held.reasonAr);
ok('load names kg and litres',
  held.reasonAr.includes('مش سايبين مكان للحمل 1 كيلو/3.6 لتر'),
  held.reasonAr);
ok('no kg-only load face',
  !held.reasonAr.includes('للحمل 1 كيلو.'), held.reasonAr);
ok('occupied still named both units',
  held.reasonAr.includes('الموجود والجاي في الطريق 22 كيلو/79.2 لتر'),
  held.reasonAr);
for (const line of held.reasonAr.split('\n'))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('load litres derived from stamp volume',
  chains.includes('oneDecimalAr(stamp.incomingReservedVolumeMl / 1000)'));
ok('no kg-only load template',
  !chains.includes('للحمل ${oneDecimalAr(stamp.incomingReservedKg)} كيلو.'));

// 60 ticks stay sound.
const state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
let t = state;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31908 OK ${pass}/${pass}` : `v31908 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
