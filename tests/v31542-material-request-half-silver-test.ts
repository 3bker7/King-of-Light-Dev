// V3.1542 — treasury and citizen purses settle in half-silver
// steps to 99.5, but material-request money floored both purses
// at whole silver: publishing, cancelling or fulfilling a
// request destroyed the treasury's or the owner's half silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  cancelMaterialRequest, publishMaterialRequest,
} from '../src/game/materialRequests';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1542, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31542-material-request-half-silver-test.ts'"));

const fresh: any = createFreshGameState(0, 11);
const treasuryOf = (s: any) => s.gold * 100 + (s.treasurySilver ?? 0);

// Publish escrows from a treasury carrying 99.5 silver.
const pub = publishMaterialRequest(
  { ...fresh, gold: 5, treasurySilver: 99.5 }, 'market', 'glass', 1, 0);
const escrow = pub.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('treasury half silver survives publish escrow',
  pub.ok && escrow > 0 && treasuryOf(pub.state) === 599.5 - escrow,
  `${treasuryOf(pub.state)} escrow ${escrow}`);

const pubHalf = publishMaterialRequest(
  { ...fresh, gold: 1, treasurySilver: 0.5 }, 'market', 'glass', 1, 0);
const escrowHalf = pubHalf.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('treasury half silver alone survives publish',
  pubHalf.ok && treasuryOf(pubHalf.state) === 100.5 - escrowHalf,
  `${treasuryOf(pubHalf.state)} escrow ${escrowHalf}`);

const pubForged = publishMaterialRequest(
  { ...fresh, gold: 5, treasurySilver: 150 }, 'market', 'glass', 1, 0);
const escrowForged = pubForged.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('forged treasury remainder clamped at 99.5',
  pubForged.ok && treasuryOf(pubForged.state) === 599.5 - escrowForged,
  `${treasuryOf(pubForged.state)} escrow ${escrowForged}`);

const pubWhole = publishMaterialRequest(
  { ...fresh, gold: 5, treasurySilver: 99 }, 'market', 'glass', 1, 0);
const escrowWhole = pubWhole.state.materialRequests?.[0]?.escrowSilver ?? 0;
ok('whole silver unchanged',
  pubWhole.ok && treasuryOf(pubWhole.state) === 599 - escrowWhole,
  `${treasuryOf(pubWhole.state)} escrow ${escrowWhole}`);

// Cancel refunds the escrow into a treasury carrying 99.5 silver.
const openReq = {
  id: 'matreq:market:glass:1:0', channel: 'market', resource: 'glass',
  quantity: 1, unitPriceSilver: 10, escrowSilver: 10,
  createdDay: 1, status: 'open',
};
const cancelled = cancelMaterialRequest(
  { ...fresh, gold: 5, treasurySilver: 99.5, materialRequests: [openReq] },
  openReq.id);
ok('treasury half silver survives cancel refund',
  cancelled.ok && cancelled.state.gold === 6 &&
  cancelled.state.treasurySilver === 9.5,
  `${cancelled.state.gold}/${cancelled.state.treasurySilver}`);

// Fulfilment pays the escrow to a private owner carrying 99.5.
const cube = fresh.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
const owner = fresh.citizens[0];
const stocked = {
  ...fresh,
  citizens: fresh.citizens.map((c: any, i: number) =>
    i === 0 ? { ...c, wealth: 0, wageSilver: 99.5 } : c),
  cubes: fresh.cubes.map((c: any) => c.id === cube.id
    ? { ...c, themeId: 'glass_furnace', privateOwnerId: owner.id } : c),
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      [`${cube.id}:0`]: { ...fresh.chains.stores[`${cube.id}:0`], glass: 5 },
    },
  },
};
const filled = publishMaterialRequest(stocked, 'market', 'glass', 2, 0);
const fEscrow = filled.state.materialRequests?.[0]?.escrowSilver ?? 0;
const ownerAfter = filled.state.citizens.find((c: any) => c.id === owner.id);
const ownerTotal = ownerAfter.wealth * 100 + (ownerAfter.wageSilver ?? 0);
ok('owner half silver survives fulfilment pay',
  filled.ok && filled.state.materialRequests?.[0]?.status === 'fulfilled' &&
  ownerTotal === 99.5 + fEscrow,
  `${ownerTotal} escrow ${fEscrow}`);

ok('request lines under 12 words',
  [pub, pubHalf, cancelled, filled]
    .every((r) => r.messageAr.split('\n').every((l) => words(l) < 12)),
  pub.messageAr);

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n==== V31542 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
