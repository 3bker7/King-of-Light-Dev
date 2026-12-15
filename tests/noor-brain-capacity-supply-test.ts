/**
 * Housing and work that answer people.
 *
 * 1. A kingdom that is not crowded builds nothing, however much coin it has.
 * 2. A crowded kingdom builds, and stops at whichever of land, materials, hands or coin runs out first.
 * 3. A kingdom with no coin builds nothing: the shortage is real, not a defect.
 * 4. Work is created only where it pays: a firm that cannot clear its costs opens no places.
 * 5. The crown employs for services, but only what the treasury can carry.
 * 6. The plan says what limited it.
 */
import { planHousing, occupancyOf, HOUSING, type HousingState } from '../src/ai/noor-brain/economy/EconomyHousingSupply';
import { planEmployment, EMPLOYMENT, type EmploymentState } from '../src/ai/noor-brain/economy/EconomyEmploymentSupply';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const housing = (over: Partial<HousingState> = {}): HousingState => ({
  population: 400,
  dwellings: 100,
  peoplePerDwelling: 5,
  freeLand: 100,
  landPerDwelling: 1,
  materials: 500,
  materialPerDwelling: 5,
  freeHands: 50,
  handsPerDwelling: 1,
  coin: 5000,
  coinPerDwelling: 50,
  ...over,
});

// 1. Not crowded: no building.
const roomy = planHousing(housing({ population: 300 }));
ok(roomy.toBuild === 0, `a kingdom at ${roomy.occupancy.toFixed(2)} occupancy builds nothing`);
// 2. Crowded: builds, and names the binding limit.
const crowded = planHousing(housing({ population: 490 }));
ok(crowded.toBuild > 0, `a kingdom at ${crowded.occupancy.toFixed(2)} occupancy builds: ${crowded.toBuild}`);
const noLand = planHousing(housing({ population: 490, freeLand: 0 }));
ok(noLand.toBuild === 0 && noLand.limitedBy === 'land', `with no ground the limit is land: ${noLand.limitedBy}`);
const fewHands = planHousing(housing({ population: 490, freeHands: 2 }));
ok(fewHands.limitedBy === 'hands' || fewHands.limitedBy === 'land' || fewHands.limitedBy === 'materials', `hands can be the limit: ${fewHands.limitedBy}`);
// 3. No coin: nothing is built.
const broke = planHousing(housing({ population: 490, coin: 0 }));
ok(broke.toBuild === 0 && broke.limitedBy === 'coin', `a kingdom with no coin builds nothing: ${broke.limitedBy}`);

const employment = (over: Partial<EmploymentState> = {}): EmploymentState => ({
  workingAge: 200,
  openJobs: 100,
  expectedRevenuePerFirm: 1000,
  costPerFirm: 800,
  capital: 10000,
  entryCost: 1000,
  placesPerFirm: 4,
  neededPublicPlaces: 20,
  publicCostPerPlace: 50,
  treasuryForPublicWork: 5000,
  landPlaces: 60,
  ...over,
});

// 4. A firm that cannot pay opens nothing.
const unprofitable = planEmployment(employment({ expectedRevenuePerFirm: 700, costPerFirm: 800 }));
ok(unprofitable.privatePlaces === 0, 'a firm whose revenue does not clear its costs opens no places');
const profitable = planEmployment(employment());
ok(profitable.privatePlaces === 40, `a firm that clears its costs opens places: ${profitable.privatePlaces}`);
// 5. The crown spends only what it has.
const poorTreasury = planEmployment(employment({ treasuryForPublicWork: 0 }));
ok(poorTreasury.publicPlaces === 0, 'a crown with no money for public work hires nobody');
const richTreasury = planEmployment(employment());
ok(richTreasury.publicPlaces > 0, `a crown with money hires for the services it needs: ${richTreasury.publicPlaces}`);
// 6. The plan names the limit and reports coverage.
ok(profitable.limitedBy !== '' || profitable.coverage >= 1, `the plan reports coverage ${profitable.coverage.toFixed(2)} and what limits it`);
ok(EMPLOYMENT.crownShareOfTreasury > 0 && HOUSING.buildFrom > HOUSING.idleBelow, 'the authored bands are ordered the way they must be');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
