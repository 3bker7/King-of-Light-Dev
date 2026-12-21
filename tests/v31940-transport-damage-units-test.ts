// V3.1940 — the declared transport-damage line printed the lost
// quantity bare («خُصم 2 من الحمل»), while sibling quantity faces
// name «وحدة» via countedNounAr (V3.1689). The lost amount now names
// its units with the oblique dual after the verb. Display only; no
// damage, load, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { applyTransportDamage, createEmptyChainState } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1940, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31940-transport-damage-units-test.ts'"));

const base = (amount: number) => {
  const chains = createEmptyChainState();
  chains.jobs = [{
    id: 1, resource: 'bread', amount, fromKey: '1:0', toKey: '2:0',
    fromCubeId: 1, toCubeId: 2, departTick: 0, arriveTick: 5,
    carrierCitizenId: 7, pathCells: 4, phase: 'to_dest', requestId: 'r1',
  } as never];
  return chains;
};

for (const [lost, face] of [
  [1, 'خُصم 1 وحدة من الحمل'],
  [2, 'خُصم 2 وحدتين من الحمل'],
  [3, 'خُصم 3 وحدات من الحمل'],
  [11, 'خُصم 11 وحدة من الحمل'],
] as const) {
  const damaged = applyTransportDamage(base(lost + 4), 1, lost);
  ok(`lost ${lost} names units`, damaged.ok && damaged.lostQty === lost &&
    damaged.reasonAr.includes(face), damaged.reasonAr);
  ok(`lost ${lost} lines under 12 words`,
    damaged.reasonAr.split('\n').every((l) => words(l) < 12), damaged.reasonAr);
}

const src = readFileSync('src/game/chains.ts', 'utf8');
ok('no bare lost-qty template left',
  !src.includes('خُصم ${lostQty} من الحمل'));

// 60 ticks stay sound.
const T = Date.UTC(2026, 11, 21, 12);
let t = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31940 OK ${pass}/${pass}` : `v31940 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
