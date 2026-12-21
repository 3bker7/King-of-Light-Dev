// V3.1912 — the material-chain capacity refusal printed the load
// and the room as bare numbers («لا يتسع لـ3 من حجر — المتاح 2
// فقط»), while sibling capacity faces name the unit. Name both
// quantities in units, oblique dual after لـ. Display only; no
// capacity or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { addOpeningBatch, createProductionLedger } from '../src/game/productionLedger';
import { capacityFit } from '../src/game/materialChains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1912, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31912-chain-capacity-units-test.ts'"));

let refN = 0;
const stocked = (stoneQty: number) => {
  const r = addOpeningBatch(createProductionLedger(), {
    resource: 'stone', quantity: stoneQty, ownerId: 'maker-1',
    locationId: 'shop-1', custodyId: 'maker-1',
    qualityPermille: 1000, tick: 1, reason: 'genesis',
    openingReference: `v31912-open-${++refN}`,
  });
  if (!r.ok) throw new Error(r.error.message);
  return r.value.ledger;
};

// Shop shelf holds 2 stone (10 of 20 kg): room for 2 more, load of 3.
const dual = capacityFit({
  ledger: stocked(2), locationId: 'shop-1', kind: 'shop',
  resource: 'stone', qty: 3,
});
ok('dual room refused', !dual.ok && dual.maxQty === 2, dual.reasonAr);
ok('load named in units', dual.reasonAr.includes('لا يتسع لـ3 وحدات من حجر'),
  dual.reasonAr);
ok('dual room named nominative', dual.reasonAr.includes('المتاح 2 وحدتان فقط'),
  dual.reasonAr);
ok('no bare load', !dual.reasonAr.includes('لـ3 من'), dual.reasonAr);
ok('no bare room', !dual.reasonAr.includes('المتاح 2 فقط'), dual.reasonAr);

// Shelf holds 3 stone: room for 1, load of 2 (oblique dual after لـ).
const single = capacityFit({
  ledger: stocked(3), locationId: 'shop-1', kind: 'shop',
  resource: 'stone', qty: 2,
});
ok('single room refused', !single.ok && single.maxQty === 1, single.reasonAr);
ok('dual load oblique', single.reasonAr.includes('لا يتسع لـ2 وحدتين من حجر'),
  single.reasonAr);
ok('single room named', single.reasonAr.includes('المتاح 1 وحدة فقط'),
  single.reasonAr);

// Empty warehouse: room for 8 stone, load of 11 (many form).
const many = capacityFit({
  ledger: createProductionLedger(), locationId: 'wh-1', kind: 'warehouse',
  resource: 'stone', qty: 11,
});
ok('many refused', !many.ok && many.maxQty === 8, many.reasonAr);
ok('many load named', many.reasonAr.includes('لا يتسع لـ11 وحدة من حجر'),
  many.reasonAr);
ok('many room named', many.reasonAr.includes('المتاح 8 وحدات فقط'),
  many.reasonAr);

for (const text of [dual.reasonAr, single.reasonAr, many.reasonAr])
  for (const line of text.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/materialChains.ts', 'utf8');
ok('no bare refusal template',
  !src.includes('لا يتسع لـ${args.qty} من'));
ok('refusal names both units',
  src.includes('لا يتسع لـ${unitsObjectCountAr(args.qty)} من ${def.nameAr}')
  && src.includes('المتاح ${unitsCountAr(maxQty)} فقط'));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31912 OK ${pass}/${pass}` : `v31912 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
