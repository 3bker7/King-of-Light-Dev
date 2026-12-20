// V3.1541 — citizen and treasury purses settle in half-silver
// steps to 99.5, but supply-contract money helpers floored both
// purses at whole silver: settling a contract destroyed the half
// silver of the credited citizen and of the treasury.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { settleSupplyContract } from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1541, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31541-supply-contract-half-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const citizenId = base.citizens[0].id;
const mk = (kind: string, wageSilver: number, gold: number, treasurySilver: number) => ({
  ...base, gold, treasurySilver,
  citizens: base.citizens.map((c: any, i: number) =>
    i === 0 ? { ...c, wealth: 0, wageSilver } : c),
  supplyContracts: [{
    id: 'c1', kind, counterpartyCitizenId: citizenId,
    cubeId: 0, slot: 0, resource: 'bread', quantity: 1,
    deliveredQuantity: 1, unitPriceSilver: 10, escrowSilver: 10,
    compensationCapSilver: 0, createdMonth: base.totalMonths,
    dueMonth: base.totalMonths + 1, status: 'delivered',
    reasonAr: 'عقد توريد',
  }],
});
const purse = (s: any) => {
  const c = s.citizens.find((x: any) => x.id === citizenId);
  return `${c.wealth}/${c.wageSilver}`;
};

// state_supply settle credits the citizen the delivered value.
const credited = settleSupplyContract(mk('state_supply', 99.5, 5, 0), 'c1');
ok('citizen half silver survives contract credit',
  credited.ok && purse(credited.state) === '1/9.5', purse(credited.state));

const halfOnly = settleSupplyContract(mk('state_supply', 0.5, 5, 0), 'c1');
ok('half silver alone survives contract credit',
  halfOnly.ok && purse(halfOnly.state) === '0/10.5', purse(halfOnly.state));

const forged = settleSupplyContract(mk('state_supply', 150, 5, 0), 'c1');
ok('forged citizen remainder clamped at 99.5',
  forged.ok && purse(forged.state) === '1/9.5', purse(forged.state));

const whole = settleSupplyContract(mk('state_supply', 99, 5, 0), 'c1');
ok('whole silver unchanged',
  whole.ok && purse(whole.state) === '1/9', purse(whole.state));

// supply settle pays the delivered value into the treasury.
const treasury = settleSupplyContract(mk('supply', 0, 5, 99.5), 'c1');
ok('treasury half silver survives contract settle',
  treasury.ok && treasury.state.gold === 6 &&
  treasury.state.treasurySilver === 9.5,
  `${treasury.state.gold}/${treasury.state.treasurySilver}`);

const treasuryHalf = settleSupplyContract(mk('supply', 0, 0, 0.5), 'c1');
ok('treasury half silver alone survives settle',
  treasuryHalf.ok && treasuryHalf.state.gold === 0 &&
  treasuryHalf.state.treasurySilver === 10.5,
  `${treasuryHalf.state.gold}/${treasuryHalf.state.treasurySilver}`);

ok('settle lines under 12 words',
  [credited, halfOnly, forged, whole, treasury, treasuryHalf]
    .every((r) => r.toastAr.split('\n').every((l) => words(l) < 12)),
  credited.toastAr);

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31541 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
