// V3.1071 — one birth per couple per month. ChatGPT audit proved
// the same couple could bear more than one newborn in the same
// monthly cycle: pickFromBirthCoupleIndex never marked a couple
// used, and buildBirthCoupleIndex never read parentIds/birthMonth
// of children already born this month. No twin mechanic exists in
// the code, so a second same-month newborn for one couple is a
// defect, not twins. Fix: bornPairsThisMonth derived from
// parentIds + birthMonth === totalMonths (no new save field), and
// a picked couple is exhausted for the rest of the reconcile.
// No growth/economy numbers change: total target is unchanged,
// extra growth simply arrives instead of a second same-couple birth.
import { countHouseUnitsByCube, reconcileCitizens, standingHomeCubeIdByCitizenId } from '../src/game/citizens';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
check('boot stamp >=V3.1071',
  Number(GAME_VERSION.split('.')[1]) >= 1071, GAME_VERSION);

const fresh = createFreshGameState(99);
const template: any = fresh.citizens[0];
const house = { ...fresh.cubes[0], owner: 'player', themeId: 'house', secondThemeId: null, degraded: false } as Cube;
const TM = 12;
function mk(over: any): any {
  return {
    ...template, spouseId: null, parentIds: null, jobCubeId: null,
    homeCubeId: house.id, hotelCubeId: null, wealth: 0, memories: [],
    housingRequestMonth: null, marriedMonth: null, ...over,
  };
}
const couple = () => [
  mk({ id: 1, gender: 'm', birthMonth: TM - 30, householdId: 1, spouseId: 2, marriedMonth: TM - 6 }),
  mk({ id: 2, gender: 'f', birthMonth: TM - 28, householdId: 1, spouseId: 1, marriedMonth: TM - 6 }),
];
let seed = 7;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function grow(citizens: any[], add: number, month = TM) {
  return reconcileCitizens({
    nextCitizenId: 100, totalMonths: month, citizenWealth: 0, policeRecords: [],
    citizens: citizens.map((x) => ({ ...x })), population: citizens.length + add, rng,
    houseUnitsByCube: countHouseUnitsByCube([house]),
    standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId([house], citizens),
  } as never);
}
const newbornsOf = (r: any) => r.citizens.filter((x: any) => x.parentIds && x.birthMonth === TM);

// Control: one growth slot -> exactly one birth for the couple.
{
  const r = grow(couple(), 1);
  check('one slot: one birth', r.birthsCount === 1 && newbornsOf(r).length === 1,
    `births ${r.birthsCount}`);
}
// Defect: two growth slots in one reconcile must not give the same
// couple two newborns in the same month; the second slot arrives.
{
  const r = grow(couple(), 2);
  check('two slots same month: at most one birth per couple',
    newbornsOf(r).length === 1, `newborns ${newbornsOf(r).length} births ${r.birthsCount}`);
  check('two slots: population target still met', r.citizens.length === 4,
    `len ${r.citizens.length}`);
}
// Defect across reconciles: a child already born this month blocks
// a second birth for the same couple in a later same-month call.
{
  const withBaby = [...couple(),
    mk({ id: 3, gender: 'm', birthMonth: TM, householdId: 1, parentIds: [1, 2] })];
  const r = grow(withBaby, 1);
  check('already born this month: no second birth', r.birthsCount === 0,
    `births ${r.birthsCount}`);
  check('already born this month: growth arrives instead', r.arrivalsCount === 1,
    `arr ${r.arrivalsCount}`);
}
// Next month the same couple may bear again (no permanent block).
{
  const withBaby = [...couple(),
    mk({ id: 3, gender: 'm', birthMonth: TM, householdId: 1, parentIds: [1, 2] })];
  const r = grow(withBaby, 1, TM + 1);
  check('next month: couple eligible again', r.birthsCount === 1,
    `births ${r.birthsCount} arr ${r.arrivalsCount}`);
}
// Two different couples: each may bear once in the same month.
{
  const two = [...couple(),
    mk({ id: 3, gender: 'm', birthMonth: TM - 31, householdId: 2, spouseId: 4, marriedMonth: TM - 5 }),
    mk({ id: 4, gender: 'f', birthMonth: TM - 27, householdId: 2, spouseId: 3, marriedMonth: TM - 5 })];
  const r = grow(two, 2);
  const pairs = new Set(newbornsOf(r).map((x: any) => [...x.parentIds].sort((a: number, b: number) => a - b).join(':')));
  check('two couples: two births, distinct pairs', r.birthsCount === 2 && pairs.size === 2,
    `births ${r.birthsCount} pairs ${[...pairs].join(',')}`);
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
