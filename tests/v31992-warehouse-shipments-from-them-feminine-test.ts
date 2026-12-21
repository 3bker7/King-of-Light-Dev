// V3.1992 — the warehouse/shop shipment line printed a fixed
// masculine plural pronoun for feminine shipments («منهم
// 1 شحنة مستنية» and «منهم 2 شحنتان مستنيتان»), while sibling
// pronoun lines agree through fromThemAr (V3.1989–V3.1991).
// Now the pronoun agrees with the total shipments in the
// feminine («منها» at one and at non-human plural counts,
// «منهما» at two). Display only; no transport rule or
// frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1992, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v31992-warehouse-shipments-from-them-feminine-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shop = fresh.cubes.find((c) => c.themeId === 'shop')!;
const key = makeSlotKey(shop.id, 0);

const lineWith = (total: number, waiting: number): string => {
  const jobs: TransportJob[] = [];
  for (let i = 0; i < total; i++) {
    jobs.push({
      id: 3000 + i, resource: 'wheat', amount: 1,
      fromKey: '0:0', toKey: key,
      ...(i < waiting ? { carrierWaitReasonAr: 'مستنية حمّال' } : {}),
    } as TransportJob);
  }
  const state: GameState = {
    ...fresh,
    chains: { ...fresh.chains, jobs },
  };
  return warehouseShopShipmentCapacityTransportView(state, shop.id, 0)
    .linesAr[0];
};

const cases = [
  [0, 0, 'منها 0 شحنة مستنية حمّال أو طريق.'],
  [1, 1, 'منها 1 شحنة مستنية حمّال أو طريق.'],
  [2, 2, 'منهما 2 شحنتان مستنيتان حمّال أو طريق.'],
  [4, 2, 'منها 2 شحنتان مستنيتان حمّال أو طريق.'],
  [11, 3, 'منها 3 شحنات مستنية حمّال أو طريق.'],
] as const;

for (const [total, waiting, expected] of cases) {
  const line = lineWith(total, waiting);
  ok(`feminine pronoun total ${total}`, line.includes(expected), line);
  ok(`no masculine pronoun total ${total}`,
    !line.includes('منهم '), line);
  for (const seg of line.split('\n')) {
    ok(`segment under 12 words total ${total}`, words(seg) < 12, seg);
  }
}

const src = readFileSync('src/game/warehouseShopView.ts', 'utf8');
ok('source agrees pronoun with total shipments',
  src.includes('fromThemFeminineAr(relevantJobs.length)'));
ok('no fixed masculine pronoun in source',
  !src.includes('منهم ${waitingShipmentsCountAr'));
const countSrc = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('feminine helper defined',
  countSrc.includes('export const fromThemFeminineAr'));

let sim = createFreshGameState(T0, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31992 OK ${pass}/${pass}` : `v31992 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
