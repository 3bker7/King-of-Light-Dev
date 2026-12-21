// V3.2059 — daily-bond relations line printed fixed
// feminine-singular adjectives for every contract count:
// «مسوّاة 1 عقد، مخلّة 1 عقد، قائمة 1 عقد», «مخلّة 2 عقدان»,
// «مخلّة 11 عقدًا», while عقد is masculine and the counted noun
// itself agrees. Each adjective now follows its own count via
// countedVerbAr, like the V3.2058 seats line. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2059, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32059-daily-bond-relations-agreement-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 21, 12), 7,
  createSeededRng(7));
const owner = fresh.citizens[0];
const contract = (id: string, status: string) => ({
  id, status, counterpartyCitizenId: owner.id, reasonAr: 'سبب مسجل',
});
const lineFor = (settled: number, breached: number, due: number) => {
  const state = {
    ...fresh,
    supplyContracts: [
      ...Array.from({ length: settled }, (_, i) => contract(`s${i}`, 'settled')),
      ...Array.from({ length: breached }, (_, i) => contract(`b${i}`, 'breached')),
      ...Array.from({ length: due }, (_, i) => contract(`d${i}`, 'promised')),
    ],
  } as unknown as GameState;
  const lines = deriveDailyBond(state).relationsAr.join('\n').split('\n');
  return lines.find((l) => /عقد|عقود/.test(l)) ?? '';
};

const one = lineFor(1, 1, 1);
ok('one masculine singular adjectives',
  one === 'مسوّى 1 عقد، مخلّ 1 عقد، قائم 1 عقد', one);
const two = lineFor(2, 2, 2);
ok('two dual adjectives',
  two === 'مسوّيان 2 عقدان، مخلّان 2 عقدان، قائمان 2 عقدان', two);
const three = lineFor(3, 3, 3);
ok('three feminine plural adjectives stay',
  three === 'مسوّاة 3 عقود، مخلّة 3 عقود، قائمة 3 عقود', three);
const eleven = lineFor(11, 11, 11);
ok('eleven masculine singular adjectives',
  eleven === 'مسوّى 11 عقدًا، مخلّ 11 عقدًا، قائم 11 عقدًا', eleven);
const mixed = lineFor(1, 2, 3);
ok('each adjective follows its own count',
  mixed === 'مسوّى 1 عقد، مخلّان 2 عقدان، قائمة 3 عقود', mixed);
const zero = lineFor(0, 0, 1);
ok('zero feminine adjectives stay',
  zero === 'مسوّاة 0 عقد، مخلّة 0 عقد، قائم 1 عقد', zero);
ok('every line under 12 words',
  [one, two, three, eleven, mixed, zero].every((l) => words(l) < 12),
  [one, two, three, eleven, mixed, zero].join(' | '));

const src = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('source has no fixed settled adjective',
  !src.includes('مسوّاة ${contractsCountAr(r.settled)}'));
ok('source has no fixed breached adjective',
  !src.includes('مخلّة ${contractsCountAr(r.breached)}'));
ok('source has no fixed due adjective',
  !src.includes('قائمة ${contractsCountAr(r.due)}'));
ok('source agrees all three adjectives',
  src.includes("countedVerbAr(r.settled, 'مسوّى', 'مسوّيان', 'مسوّاة')") &&
  src.includes("countedVerbAr(r.breached, 'مخلّ', 'مخلّان', 'مخلّة')") &&
  src.includes("countedVerbAr(r.due, 'قائم', 'قائمان', 'قائمة')"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim && sim.population >= 0,
  `pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
