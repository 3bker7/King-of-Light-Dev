// V3.2060 — interdependence reputation line printed fixed
// feminine «قائمة 1 عقد» / «قائمة 2 عقدان» / «قائمة 11 عقدًا»
// (عقد masculine), while the counted noun itself agrees and
// sibling adjectives agree via countedVerbAr (V3.2059
// «قائم/قائمان/قائمة»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveInterdependenceLines } from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2060, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32060-supply-due-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const owner = fresh.citizens[0];
const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId)!;
const contract = (id: string, status: string) => ({
  id, kind: 'supply', counterpartyCitizenId: owner.id,
  cubeId: cube.id, slot: 0, resource: 'bread', quantity: 10,
  deliveredQuantity: 0, unitPriceSilver: 5, escrowSilver: 50,
  compensationCapSilver: 10, createdMonth: 1, dueMonth: 2,
  status, reasonAr: 'عقد توريد',
});
const lineFor = (due: number) => {
  const state = {
    ...fresh,
    supplyContracts: [
      contract('s0', 'settled'),
      ...Array.from({ length: due }, (_, i) => contract(`d${i}`, 'promised')),
    ],
  } as unknown as GameState;
  const lines = deriveInterdependenceLines(state).join('\n').split('\n');
  return lines.find((l) => l.includes('ما كملتش')) ?? '';
};

const zero = lineFor(0);
ok('zero feminine adjective stays',
  zero === 'ما كملتش 0 عقد، قائمة 0 عقد', zero);
const one = lineFor(1);
ok('one masculine singular adjective',
  one === 'ما كملتش 0 عقد، قائم 1 عقد', one);
const two = lineFor(2);
ok('two dual adjective',
  two === 'ما كملتش 0 عقد، قائمان 2 عقدان', two);
const three = lineFor(3);
ok('three feminine adjective stays',
  three === 'ما كملتش 0 عقد، قائمة 3 عقود', three);
const eleven = lineFor(11);
ok('eleven masculine singular adjective',
  eleven === 'ما كملتش 0 عقد، قائم 11 عقدًا', eleven);
ok('every line under 12 words',
  [zero, one, two, three, eleven].every((l) => words(l) < 12),
  [zero, one, two, three, eleven].join(' | '));

const src = readFileSync('src/game/supplyContracts.ts', 'utf8');
ok('source has no fixed due adjective',
  !src.includes('قائمة ${contractsCountAr(due.length)}'));
ok('source agrees due adjective',
  src.includes("countedVerbAr(due.length, 'قائم', 'قائمان', 'قائمة')"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim && sim.population >= 0,
  `pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
