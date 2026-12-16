/**
 * The livelihood reading, checked against the model's own arithmetic and then against the line.
 *
 * 1. The restated formula agrees with Life.livelihoodOf on known values.
 * 2. A man under the line is told which term costs him most.
 * 3. The reading says whether skill, crowding, both or neither would clear the line.
 * 4. Across men, the shares are counted rather than averaged.
 */
import { readLivelihood, readKingdomLivelihood, monthlyLivelihood, crowdTermOf } from '../src/ai/noor-brain/economy/EconomyLivelihood';
import { livelihoodOf } from '../src/ai/noor-brain/Life';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

// 1. Agreement with the model's own function, on records built by hand.
const rec = { trade: 'fish', village: 'ghadir', skill: 0.5, strength: 0.7 } as never;
const modelPay = livelihoodOf(rec, 0.2);
const mine = monthlyLivelihood({ pay: 45, skill: 0.5, fit: 1, strength: 0.7, crowdShare: 0.2 });
ok(Math.abs(modelPay - mine) <= 1, `the restated formula matches Life.livelihoodOf: ${modelPay} against ${mine}`);

// 2 and 3. Under the line, and what would clear it.
const crowded = readLivelihood({ pay: 45, skill: 0.8, fit: 1, strength: 0.8, crowdShare: 0.7 }, 24);
ok(crowded.underLine, `a crowded trade leaves him under the line: ${crowded.monthly}`);
ok(crowded.biggestLoss === 'crowding', `and crowding is named as the cost: ${crowded.biggestLoss}`);
ok(!crowded.clearsWithFullSkill && crowded.clearsWithNoCrowding, 'skill alone would not save him, leaving the crowd would');
const clear = readLivelihood({ pay: 45, skill: 0.8, fit: 1, strength: 0.8, crowdShare: 0.1 }, 24);
ok(!clear.underLine && clear.biggestLoss === 'none', `an uncrowded trade clears the line: ${clear.monthly}`);

// 4. Across men.
const kingdom = readKingdomLivelihood([crowded, clear, readLivelihood({ pay: 40, skill: 0.3, fit: 0.6, strength: 0.5, crowdShare: 0.5 }, 24)]);
ok(kingdom.men === 3 && kingdom.underLine >= 2, `the kingdom counts who is under the line: ${kingdom.underLine} of ${kingdom.men}`);
ok(kingdom.clearsWithNeither >= 1, `and who no single change would save: ${kingdom.clearsWithNeither}`);
ok(crowdTermOf(0) === 1 && crowdTermOf(1) < 0.4, 'the crowding term runs from none to a heavy cut');
console.log('   ' + kingdom.because);

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
