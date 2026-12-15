/**
 * The income reading, checked on its own.
 *
 * 1. A household that earns less than its keep is below keep, and says what it is short of.
 * 2. A household on its keep is 'at keep', not thriving; a household with a real surplus is thriving.
 * 3. Relief is named: a household kept alive by relief is not mistaken for one that earns.
 * 4. The reading says what one more dependent would cost and what income would be needed.
 * 5. Across a kingdom, the reading counts who could carry a child and what stops the rest.
 */
import { readIncome, readKingdomIncome, INCOME, type HouseholdIncome } from '../src/ai/noor-brain/economy/EconomyHouseholdIncome';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const household = (over: Partial<HouseholdIncome> = {}): HouseholdIncome => ({
  householdId: 1,
  mouths: 5,
  workers: 1,
  sources: [{ name: 'wage', amount: 600 }],
  annualKeep: 720,
  purse: 0,
  debt: 0,
  ...over,
});

const short = readIncome(household());
ok(short.position === 'below keep', `a household earning 600 against a keep of 720 is below keep: ${short.position}`);
ok(short.surplus === -120, `and the shortfall is counted: ${short.surplus}`);
ok(short.gapForOneMore > 0, `it is short of what one more dependent needs: ${short.gapForOneMore}`);

const onKeep = readIncome(household({ sources: [{ name: 'wage', amount: 720 }] }));
ok(onKeep.position === 'at keep', `a household exactly on its keep is at keep, not thriving: ${onKeep.position}`);
const thriving = readIncome(household({ sources: [{ name: 'own business', amount: 1200 }] }));
ok(thriving.position === 'thriving', `a household with a real surplus is thriving: ${thriving.position}`);

const onRelief = readIncome(household({ sources: [{ name: 'wage', amount: 100 }, { name: 'relief', amount: 500 }] }));
ok(onRelief.keptByRelief, 'a household kept alive by relief is named as such');
ok(onRelief.mainSource === 'relief', `and relief is named as its main source: ${onRelief.mainSource}`);

ok(thriving.gapForOneMore === 0, 'a thriving household is not short of what one more dependent needs');
ok(INCOME.thrivingSurplusShare > 0, 'the thriving band is a stated share, not a guess in the code');

const kingdom = readKingdomIncome([
  household({ householdId: 1 }),
  household({ householdId: 2, sources: [{ name: 'wage', amount: 2000 }], purse: 1000 }),
  household({ householdId: 3, sources: [{ name: 'relief', amount: 700 }] }),
]);
ok(kingdom.belowKeep === 2, `the kingdom counts who is below keep: ${kingdom.belowKeep} of ${kingdom.households}`);
ok(kingdom.keptByRelief >= 1, `and who is kept by relief: ${kingdom.keptByRelief}`);
ok(kingdom.canCarryOneMore >= 1, `and who could carry one more today: ${kingdom.canCarryOneMore}`);
console.log('   ' + kingdom.because);

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
