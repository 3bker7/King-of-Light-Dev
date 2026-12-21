// V3.1899 — reserved-load refusal faces printed raw long decimals
// («المحجوز الوارد أصلًا 0.075 كجم/0.105 لتر») while sibling
// capacity faces round to one decimal (houses usedKg,
// warehouseShopView round1, signedCapacityAr toFixed(1)).
// Display only; no capacity/economy number changed.
import { readFileSync } from 'node:fs';
import { destinationReservationDecision } from '../src/game/capacityLedger';
import type { StorageFacility } from '../src/game/storageDistribution';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1899, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31899-reserved-kg-plain-decimal-test.ts'"));

// Behavioural: warehouse nearly full by weight, tiny seeds reserved
// (3 x 25g/35ml = 0.075kg/0.105L raw), one more wheat refused.
const warehouse: StorageFacility = {
  key: '1:0', cubeId: 1, slot: 0, themeId: 'warehouse_bldg',
  kind: 'warehouse', owner: 'treasury', row: 0, col: 0,
  stock: { wheat: 79 },
};
const decision = destinationReservationDecision({
  facility: warehouse, good: 'wheat', qty: 1,
  incomingReserved: { seeds: 3 },
});
ok('shipment refused', !decision.ok, JSON.stringify(decision));
ok('reserved kg one decimal', decision.reasonAr.includes('0.1 كجم'), decision.reasonAr);
ok('reserved litres one decimal', decision.reasonAr.includes('0.1\nلتر') || decision.reasonAr.includes('0.1 لتر'), decision.reasonAr);
ok('no raw long decimal', !/\d\.\d{2,}/.test(decision.reasonAr), decision.reasonAr);
for (const line of decision.reasonAr.split('\n')) {
  ok(`line under 12 words: ${line.slice(0, 24)}`, words(line) < 12, line);
}

// Sibling faces in the same family: no raw kg interpolation left.
const ledger = readFileSync('src/game/capacityLedger.ts', 'utf8');
ok('ledger no raw reserved kg', !ledger.includes('${incomingReservedKg} كجم'));
ok('ledger no raw reserved litres', !ledger.includes('${reservedUsage.volumeMl / 1000}'));
const dist = readFileSync('src/game/storageDistribution.ts', 'utf8');
ok('distribution no raw held kg', !dist.includes('${heldKg} كجم'));
ok('distribution no raw claim kg', !dist.includes('${r.incomingReservedKg} كجم'));
const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('chains no raw load kg', !chains.includes('${stamp.incomingReservedKg} كيلو'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31899 OK ${pass}/${pass}` : `v31899 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
