// V3.190 partial wage-debt settlement: recorded overdue wages no
// longer wait for the owner to cover debt + current wage in full.
// Measured seed42 welfare (12m): palm/orchard/apiary wage debts of
// 14-42 gold stood beside wallet poverty 45.83% (11/24) with income
// poverty 4.17% — creditors held empty purses while owners held
// real gold below the combined all-or-nothing threshold.
// After: seed42 welfare citizen wealth 672.72 -> 682.72 gold,
// treasury 4456 -> 4446, wallet poverty held 45.83% (declared: no
// headline move), employment 95.83% held, silver conserved,
// decision-private similarity 9.09% held, certificate 39/43 seed42
// and 40/43 seed11 (seed11 fingerprints identical to V3.189).
// Early private matching before payroll was also measured and
// reverted: fingerprints identical in both seeds, no effect.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { runPrivatePayroll } from '../src/game/privateJobs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const cube = s.cubes.find(c => c.owner === 'player' && !c.themeId && c.col > 10)!;
const mk = (ownerWealth: number, filled: boolean, debt = 14, ownerSilver = 0) => {
  const citizens = s.citizens.slice(0, 4).map((c, i) => ({ ...c, id: [2, 7, 8, 9][i], wealth: i === 0 ? ownerWealth : 0, wageSilver: i === 0 ? ownerSilver : 0, jobCubeId: filled && i === 2 ? cube.id : null, jobSlot: null, jobThemeId: filled && i === 2 ? 'shop' as never : null, employerId: filled && i === 2 ? 2 : null, cvFiled: i > 0, spouseId: null, birthMonth: -360 }));
  const ads = [{ id: `pad-${cube.id}-0-1`, ownerId: 2, cubeId: cube.id, themeId: 'shop' as never, wage: 14, filledBy: filled ? 8 : null, unpaidWage: debt, unpaidWorkerId: 7 }];
  return { citizens, ads };
};
{
  // Unfilled seat, owner 13 < debt 14: pays 13, remainder 1 recorded.
  const { citizens, ads } = mk(13, false);
  const r = runPrivatePayroll({ citizens, privateAds: ads as never, totalMonths: 12 });
  const byId = new Map(r.citizens.map(c => [c.id, c]));
  check('partial pays what owner holds', byId.get(7)!.wealth === 13 && byId.get(2)!.wealth === 0);
  check('remainder stays recorded', r.privateAds[0].unpaidWage === 1 && r.privateAds[0].unpaidWorkerId === 7);
  check('books record partial', r.privateWagesPaid === 13 && r.wagesByCube[cube.id] === 13);
}
{
  // Filled seat, owner 20, debt 14 + current 14: reserve current,
  // pay 6 of debt, then current wage in full. Creditor 6, worker 14.
  const { citizens, ads } = mk(20, true);
  const r = runPrivatePayroll({ citizens, privateAds: ads as never, totalMonths: 12 });
  const byId = new Map(r.citizens.map(c => [c.id, c]));
  check('current wage reserve protected', byId.get(8)!.wealth === 14, JSON.stringify(r.citizens.map(c => [c.id, c.wealth])));
  check('partial above reserve only', byId.get(7)!.wealth === 6 && r.privateAds[0].unpaidWage === 8);
  check('owner never negative', byId.get(2)!.wealth === 0);
}
{
  // Owner at/below current reserve: no partial, debt intact, wage paid.
  const { citizens, ads } = mk(14, true);
  const r = runPrivatePayroll({ citizens, privateAds: ads as never, totalMonths: 12 });
  const byId = new Map(r.citizens.map(c => [c.id, c]));
  check('no partial at reserve', byId.get(7)!.wealth === 0 && r.privateAds[0].unpaidWage === 14);
  check('current wage still paid', byId.get(8)!.wealth === 14);
}
{
  // Silver purse counts: owner 13 gold + 50 silver = 13.5 gold purse,
  // unfilled debt 14: V3.205 pays exact 13.5, remainder 0.5 recorded in silver.
  const { citizens, ads } = mk(13, false, 14, 50);
  const r = runPrivatePayroll({ citizens, privateAds: ads as never, totalMonths: 12 });
  const byId = new Map(r.citizens.map(c => [c.id, c]));
  check('silver purse judged whole', byId.get(7)!.wealth === 13 && byId.get(7)!.wageSilver === 50 && r.privateAds[0].unpaidWage === 0 && r.privateAds[0].unpaidWageSilver === 50,
    JSON.stringify(r.citizens.map(c => [c.id, c.wealth, c.wageSilver])));
}
console.log(`v3190-partial-wage-debt: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
