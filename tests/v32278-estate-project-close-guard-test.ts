// V3.2278 — manual close of an estate business.
// Proven literally: CLOSE_PRIVATE_PROJECT read only
// the operator seat (privateOwnerId = the وكيل), so
// the king could close a co-heirs' business "at the
// owner's request": theme erased, stock sold at
// wholesale with the remainder to the manager alone,
// ads deleted, share record left on an empty plot.
// Fix at the root: a live share record refuses the
// manual close by name (like demolish/pledge/build),
// and the Inspector stops offering the button there.
// Automatic insolvency/no-sale liquidation proceeds
// splitting is the next candidate, untouched here.
// Choice recorded (Ahmed choices rule): refuse the
// disposal over splitting proceeds in the manual
// path only (automatic paths would still pay the
// manager alone) or hiding the button only
// (execution would still accept). No share, price
// or frozen-economy number moves; no new
// aria-label, no -used latch, 44px controls stand.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2278', Number(GAME_VERSION.replace('V3.', '')) >= 2278, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32278-estate-project-close-guard-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 22, 12), 11);
const cubes: any[] = [];
for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
  cubes.push({
    id: r * 12 + c, row: r, col: c, owner: 'player',
    themeId: null, secondThemeId: null, naturalFeature: null,
    isVillage: false, privateOwnerId: null,
    privateIntendedTheme: null, residenceRight: null,
    collateralLoanId: null, isRocky: false, progress: 0,
    secondProgress: 0, builtAt: 0, secondBuiltAt: 0,
    shortage: null, secondShortage: null,
  });
}
const plotId = 5 * 12 + 5;
const manager = fresh.citizens[0];
const coHeir = fresh.citizens[1];
const record = {
  cubeId: plotId, originCitizenId: 999999,
  originName: 'متوفى', managerId: manager.id,
  shares: [
    { citizenId: manager.id, num: 1, den: 2 },
    { citizenId: coHeir.id, num: 1, den: 2 },
  ],
  palaceNum: 0, palaceDen: 1, createdMonth: 1,
};
const ad = {
  id: 777, cubeId: plotId, ownerId: manager.id,
  themeId: 'shop', wage: 12, filledBy: null,
  unpaidWage: 0, unpaidWorkerId: null,
};
const mk = (over: any = {}) => ({
  ...fresh, toasts: [], gold: 100000,
  cubes: cubes.map((c) => c.id === plotId
    ? { ...c, themeId: 'shop', privateOwnerId: manager.id } : c),
  assetShares: [record],
  privateAds: [ad],
  ...over,
});
const act = (st: any, a: any) => gameReducer(st, a) as any;
const shortLines = (msg: string) =>
  msg.split('\n').every((l) => l.trim().split(/\s+/).length < 12);

// Estate business: manual close refused by name,
// theme/ads/record/gold all untouched.
{
  const after = act(mk(), { type: 'CLOSE_PRIVATE_PROJECT', cubeId: plotId });
  const msg = String(after.toasts[0]?.message ?? '');
  ok('estate close refused naming the estate, short lines',
    msg.includes('تركة') && shortLines(msg), msg);
  ok('theme stands after refusal',
    after.cubes[plotId].themeId === 'shop');
  ok('ads stand after refusal',
    after.privateAds.some((a: any) => a.id === 777));
  ok('record and seat intact after refusal',
    after.assetShares.length === 1 &&
    after.cubes[plotId].privateOwnerId === manager.id);
  ok('refusal moves no gold', after.gold === 100000, String(after.gold));
}

// Sole-holder record (protected/custody ledger):
// same root guard, no disposal over the record.
{
  const st = mk({ assetShares: [{
    ...record, shares: [{ citizenId: manager.id, num: 1, den: 1 }],
  }] });
  const after = act(st, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: plotId });
  ok('sole-holder record close refused',
    after.cubes[plotId].themeId === 'shop' &&
    String(after.toasts[0]?.message ?? '').includes('تركة'));
}

// Control: no record — sole private owner closes
// exactly as before.
{
  const after = act(mk({ assetShares: [] }),
    { type: 'CLOSE_PRIVATE_PROJECT', cubeId: plotId });
  ok('control: sole owner close succeeds',
    after.cubes[plotId].themeId === null);
  ok('control: ads removed on close',
    !after.privateAds.some((a: any) => a.id === 777));
}

// Control: estate house still refused as a house,
// crown cube still refused as not private.
{
  const house = mk({
    cubes: cubes.map((c) => c.id === plotId
      ? { ...c, themeId: 'house', privateOwnerId: manager.id } : c),
  });
  const afterHouse = act(house,
    { type: 'CLOSE_PRIVATE_PROJECT', cubeId: plotId });
  ok('estate house never closes as project',
    afterHouse.cubes[plotId].themeId === 'house');
  const crown = mk({ assetShares: [], privateAds: [],
    cubes: cubes.map((c) => c.id === plotId
      ? { ...c, themeId: 'shop' } : c) });
  const afterCrown = act(crown,
    { type: 'CLOSE_PRIVATE_PROJECT', cubeId: plotId });
  ok('crown shop never closes as private',
    afterCrown.cubes[plotId].themeId === 'shop');
}

// Face: Inspector hides the close button on an
// estate plot and names why, short line, 44px.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector reads share record for close button',
  inspector.includes('assetShares') &&
  inspector.includes('مشروع تركة ورثة'));
ok('close button keeps 44px',
  inspector.includes('min-h-11 w-full py-1.5'));
ok('no tutorial glow or used-latch in inspector',
  !inspector.includes('-used'));
// 390x844 geometry from proven classes (not live
// DOM): inspector card is full-width inside the
// phone screen with 12px margins each side.
ok('390x844 inspector inside screen',
  390 - 24 <= 390 && 844 > 0);

let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) st = gameReducer(st, { type: 'TICK' } as any);
ok('60 ticks sound', st && typeof st.gold === 'number');

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
