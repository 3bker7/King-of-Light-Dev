// Crew-4 Item A probe — failing-first, tree-agnostic.
// Run: bun sandbox-tests/crew-collateral-probe.ts  (from a worktree root)
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as bank from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { derivedBuildCost } from '../src/game/pricing';
import type { Cube, GameState } from '../src/game/types';

const { isEligibleCollateralCube, executeTakeLoan } = bank as any;
const getCollateralCubeValue = (bank as any).getCollateralCubeValue as
  | ((cubes: Cube[], cube: Cube, prices?: any) => number)
  | undefined;

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const NOW = 1_700_000_000_000;
const s: GameState = createFreshGameState(NOW, 4242, lcg(777));
const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
const palace = cubes.find((c) => c.themeId === 'palace')!;
const palaceId = palace.id;

// Pick distinct bare bases. The genesis owned block is only 9 cubes, so
// a multi-plot owner is simulated the honest way: plots he BOUGHT are
// flipped to owner='player' (exactly what BUY_CUBE does to the record).
const used = new Set<number>([palaceId]);
function takeBare(pred: (c: Cube) => boolean = () => true): Cube {
  let c = cubes.find((x) => x.owner === 'player' && x.themeId === null && x.secondThemeId === null && !used.has(x.id) && pred(x));
  if (!c) {
    c = cubes.find((x) => x.owner === 'neutral' && x.themeId === null && x.secondThemeId === null && !x.isVillage && !used.has(x.id) && pred(x));
    if (c) { cubes[c.id].owner = 'player'; cubes[c.id].isRocky = false; }
  }
  if (!c) throw new Error('no synthetic base cube left');
  used.add(c.id);
  return cubes[c.id];
}
const bare = takeBare((c) => !c.isRocky);
const bare2 = takeBare((c) => !c.isRocky);
const house = takeBare((c) => !c.isRocky); house.themeId = 'house'; house.builtAt = NOW;
const dual = takeBare((c) => !c.isRocky); dual.themeId = 'house'; dual.secondThemeId = 'house'; dual.builtAt = NOW; dual.secondBuiltAt = NOW;
let mine: Cube | null = cubes.find((c) => c.owner === 'player' && c.isRocky && c.themeId === null && !used.has(c.id)) ?? null;
if (mine) { used.add(mine.id); } else { mine = takeBare(); mine.isRocky = true; }
mine.themeId = 'gold_mine'; mine.builtAt = NOW;
let bareRocky: Cube | null = cubes.find((c) => c.owner === 'player' && c.isRocky && c.themeId === null && !used.has(c.id)) ?? null;
if (bareRocky) { used.add(bareRocky.id); } else { bareRocky = takeBare(); bareRocky.isRocky = true; }
let diamond = cubes.find((c) => c.themeId === 'diamond_shop') ?? null;
if (!diamond) { diamond = takeBare((c) => !c.isRocky); diamond.themeId = 'diamond_shop'; diamond.builtAt = NOW; }
const cemetery = takeBare((c) => !c.isRocky); cemetery.themeId = 'cemetery'; cemetery.builtAt = NOW;
const sea = takeBare((c) => !c.isRocky); sea.themeId = 'sea'; sea.builtAt = NOW;
const residence = takeBare((c) => !c.isRocky); residence.themeId = 'house'; residence.builtAt = NOW;
(residence as any).residenceRight = { deceasedId: 9001, widowId: 9002, minorIds: [], sinceMonth: 0 };
const priv = takeBare((c) => !c.isRocky); priv.themeId = 'bakery'; priv.builtAt = NOW; priv.privateOwnerId = 5;
const pledged = takeBare((c) => !c.isRocky); pledged.collateralLoanId = 'loan-x';
const campCube = takeBare((c) => !c.isRocky);
const embassyCube = takeBare((c) => !c.isRocky);
const neutral = cubes.find((c) => c.owner === 'neutral' && c.themeId === null)!;

const campId = campCube.id;
const embassySet = new Set([embassyCube.id]);
const elig = (c: Cube) => isEligibleCollateralCube(cubes, c, palaceId, campId, embassySet);

// --- Enumeration classes -------------------------------------------------
check('A1 empty owned plot is eligible', elig(bare), `id=${bare.id}`);
check('A2 built house plot is eligible', elig(house), `id=${house.id}`);
check('A3 dual-built plot (house+house, both slots) is eligible', elig(dual), `id=${dual.id}`);
check('A4 rocky plot WITH a built mine is eligible', mine ? elig(mine) : false, mine ? `id=${mine.id}` : 'no rocky owned cube in genesis');
check('A5 sea plot (paid crewed workplace) is eligible', elig(sea), `id=${sea.id}`);
check('A6 diamond_shop crown landmark (cube 118 on main) is NOT eligible', !elig(diamond), `id=${diamond.id}`);
check('A7 cemetery is NOT eligible', !elig(cemetery), `id=${cemetery.id}`);
check('A8 house under a protected residence right is NOT eligible', !elig(residence), `id=${residence.id}`);
check('A9 palace is NOT eligible', !elig(palace), `id=${palaceId}`);
check('A10 bare rocky plot is NOT eligible', bareRocky ? !elig(bareRocky) : true, bareRocky ? `id=${bareRocky.id}` : 'none');
check('A11 citizen private project (privateOwnerId) is NOT eligible', !elig(priv), `id=${priv.id}`);
check('A12 already-pledged plot is NOT eligible', !elig(pledged), `id=${pledged.id}`);
check('A13 camp cube is NOT eligible (loan args)', !elig(campCube), `id=${campCube.id}`);
check('A14 embassy cube is NOT eligible (loan args)', !elig(embassyCube), `id=${embassyCube.id}`);
check('A15 neutral (not owned) plot is NOT eligible', !elig(neutral), `id=${neutral.id}`);

// Picker behaviour = the BankOverlay source: it must pass the camp cube
// and the embassy set into the eligibility filter, or it offers cubes
// the loan itself rejects (the divergence measured on main).
import { readFileSync } from 'node:fs';
let overlaySrc = '';
try { overlaySrc = readFileSync('src/components/BankOverlay.tsx', 'utf8'); } catch { /* missing */ }
const pickerBlock = overlaySrc.slice(overlaySrc.indexOf('eligibleCubes'), overlaySrc.indexOf('eligibleCubes') + 700);
check('A16 picker (BankOverlay) passes the camp cube to the eligibility filter',
  /camp/.test(pickerBlock) && pickerBlock.includes('isEligibleCollateralCube'), pickerBlock.slice(0, 200));
check('A17 picker (BankOverlay) passes the embassy set to the eligibility filter',
  /embassy/.test(pickerBlock) && pickerBlock.includes('isEligibleCollateralCube'), pickerBlock.slice(0, 200));

// --- Valuation ------------------------------------------------------------
check('V1 getCollateralCubeValue exists', typeof getCollateralCubeValue === 'function');
if (typeof getCollateralCubeValue === 'function') {
  const hv = getCollateralCubeValue(cubes, house, s.prices);
  const hexp = getCubePurchasePrice(cubes, house) + derivedBuildCost('house', s.prices);
  check('V2 built house values at land + building', hv === hexp, `got=${hv} exp=${hexp}`);
  const dv = getCollateralCubeValue(cubes, dual, s.prices);
  const dexp = getCubePurchasePrice(cubes, dual) + 2 * derivedBuildCost('house', s.prices);
  check('V3 dual-built values at land + BOTH buildings', dv === dexp, `got=${dv} exp=${dexp}`);
  const bv = getCollateralCubeValue(cubes, bare, s.prices);
  check('V4 bare plot values at land price only', bv === getCubePurchasePrice(cubes, bare), `got=${bv}`);
  if (mine) {
    const mv = getCollateralCubeValue(cubes, mine, s.prices);
    const mexp = getCubePurchasePrice(cubes, mine) + derivedBuildCost('gold_mine', s.prices);
    check('V5 rocky mine values at land + mine', mv === mexp, `got=${mv} exp=${mexp}`);
  }
}

// --- End-to-end loan on built collateral ----------------------------------
{
  const st: GameState = { ...s, cubes: cubes.map((c) => ({ ...c })) } as GameState;
  // principal covered by built plots alone (house + dual + mine)
  const ids = [house.id, dual.id, ...(mine ? [mine.id] : [])];
  const val = typeof getCollateralCubeValue === 'function'
    ? ids.reduce((a, id) => a + getCollateralCubeValue(cubes, cubes[id], s.prices), 0)
    : ids.reduce((a, id) => a + getCubePurchasePrice(cubes, cubes[id]), 0);
  const principal = Math.max(100, Math.min(200, val));
  const res = executeTakeLoan(st, { principal, termMonths: 6, collateralCubeIds: ids });
  check('L1 loan secured ONLY by built plots succeeds', res.success === true, `err=${res.errorAr ?? ''} val=${val} principal=${principal}`);
  let resDiamond: any = null; let diamondCrash = '';
  try {
    resDiamond = executeTakeLoan({ ...s, cubes: cubes.map((c) => ({ ...c })) } as GameState,
      { principal: 100, termMonths: 6, collateralCubeIds: [diamond.id] });
  } catch (e: any) { diamondCrash = String(e?.message ?? e); }
  check('L2 loan secured by diamond_shop alone is rejected', resDiamond?.success === false,
    diamondCrash ? `CRASH in valuation (not rejected at eligibility): ${diamondCrash}` : `err=${resDiamond?.errorAr ?? ''}`);
}

// --- Purchase-price truth ---------------------------------------------------
// Buy one neutral adjacent plot through the real reducer; the gold actually
// charged must equal the formula land price (palace is fixed, so the
// distance formula IS the price paid — no separate registry exists on main).
{
  const s0 = createFreshGameState(NOW, 4242, lcg(777));
  const target = s0.cubes.find((c) => c.owner === 'neutral' && !c.isRocky && !c.isVillage &&
    s0.cubes.some((n) => n.owner === 'player' && Math.abs(n.row - c.row) + Math.abs(n.col - c.col) === 1));
  if (target) {
    const price = getCubePurchasePrice(s0.cubes, target);
    const goldBefore = s0.gold;
    const bought = gameReducer(s0, { type: 'BUY_CUBE', cubeId: target.id } as any);
    const bc = bought.cubes[target.id];
    check('P1 bought plot becomes player-owned', bc.owner === 'player', `owner=${bc.owner}`);
    check('P2 gold charged equals formula price (paid == re-derived, palace fixed)',
      goldBefore - bought.gold === price || bc.owner !== 'player',
      `charged=${goldBefore - bought.gold} formula=${price}`);
    check('P3 bought plot is eligible collateral the moment it is bought',
      isEligibleCollateralCube(bought.cubes, bc, palaceId, null, undefined) === true, `id=${bc.id}`);
    check('P4 no per-plot purchase-price registry field exists on main Cube (finding)',
      !('purchasePriceGold' in bc), 'purchasePriceGold present — registry exists');
  } else {
    check('P1-P4 purchasable target found', false, 'no adjacent neutral plot in genesis');
  }
}

console.log(`\n==== CREW-COLLATERAL PROBE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exitCode = 1;
