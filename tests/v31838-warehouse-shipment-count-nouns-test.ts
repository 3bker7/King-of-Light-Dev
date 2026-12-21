// V3.1838 — Warehouse/shop shipment line printed the waiting
// count bare with a fixed adjective («منهم 2 مستنية حمّال»)
// and fixed incoming/outgoing adjectives («2 شحنتان جاية»);
// name the counted noun with agreeing adjectives via the
// countedNounAr family («2 شحنتان مستنيتان», «جايتان»,
// «طالعتان»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import type { GameState, TransportJob } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1838, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31838-warehouse-shipment-count-nouns-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shop = fresh.cubes.find((c) => c.themeId === 'shop')!;
const key = makeSlotKey(shop.id, 0);

const viewWith = (n: number) => {
  const jobs: TransportJob[] = [];
  for (let i = 0; i < n; i++) {
    jobs.push({
      id: 1000 + i, resource: 'wheat', amount: 1,
      fromKey: '0:0', toKey: key,
      carrierWaitReasonAr: 'مستنية حمّال',
    } as TransportJob);
    jobs.push({
      id: 2000 + i, resource: 'wheat', amount: 1,
      fromKey: key, toKey: '0:0',
    } as TransportJob);
  }
  const state: GameState = {
    ...fresh,
    chains: { ...fresh.chains, jobs },
  };
  return warehouseShopShipmentCapacityTransportView(state, shop.id, 0);
};

const cases = [
  [1, '1 شحنة جاية', '1 شحنة', 'طالعة', '1 شحنة مستنية'],
  [2, '2 شحنتان جايتان', '2 شحنتان', 'طالعتان', '2 شحنتان مستنيتان'],
  [3, '3 شحنات جاية', '3 شحنات', 'طالعة', '3 شحنات مستنية'],
  [11, '11 شحنة جاية', '11 شحنة', 'طالعة', '11 شحنة مستنية'],
] as const;

for (const [n, incoming, outgoingCount, outgoingAdj, waiting] of cases) {
  const line = viewWith(n).linesAr[0];
  ok(`incoming agrees ${n}`, line.includes(`${incoming} (`), line);
  ok(`outgoing agrees ${n}`,
    line.includes(`و\n${outgoingCount} ${outgoingAdj} (`), line);
  ok(`waiting named ${n}`,
    line.includes(`${n === 1 ? 'منهما' : 'منها'} ${waiting} حمّال أو طريق.`), line);
  for (const seg of line.split('\n')) {
    ok(`segment under 12 words ${n}`, words(seg) < 12, seg);
  }
}

const src = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('no bare waiting count', !src.includes('${waitingShipments} مستنية'));
ok('no fixed incoming adjective',
  !src.includes('${shipmentsCountAr(inboundJobs.length)} جاية'));
ok('no fixed outgoing adjective',
  !src.includes('${shipmentsCountAr(outboundJobs.length)} \\nطالعة'));
ok('helpers imported',
  src.includes('incomingShipmentsCountAr') &&
  src.includes('outgoingShipmentsCountAr') &&
  src.includes('waitingShipmentsCountAr'));

let sim = createFreshGameState(T0, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
