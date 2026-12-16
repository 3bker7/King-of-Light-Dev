/**
 * How many trades a village needs, checked on its own.
 *
 * 1. A village of five men carrying one trade is read as badly crowded; the rule gives it two.
 * 2. A village already carrying enough trades is not asked for more.
 * 3. The trades asked for never exceed what the ground suits.
 * 4. The effect on a man is what the spread would pay him, and it is only counted when he was under the line before.
 */
import { readVillage, spreadEffect, crowdTerm, CAPACITY } from '../src/ai/noor-brain/economy/EconomyVillageCapacity';

let failed = 0;
function ok(cond: boolean, what: string) {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  } else {
    console.log('ok  ', what);
  }
}

const thin = readVillage('rimmal', 5, [4, 1], 6);
ok(thin.tradesCarried === 2 && thin.largestShare === 0.8, `a village of five in two trades reads ${thin.tradesCarried} trades, largest ${thin.largestShare}`);
ok(thin.tradesWanted === 4, `the rule asks a village of five for its floor of ${thin.tradesWanted} trades`);
ok(thin.crowdTermWanted > thin.crowdTermNow, `and the crowding would ease: ${thin.crowdTermNow.toFixed(2)} to ${thin.crowdTermWanted.toFixed(2)}`);

const rich = readVillage('safa', 24, [3, 3, 3, 3, 3, 3], 6);
ok(rich.tradesWanted === rich.tradesCarried, `a village already carrying ${rich.tradesCarried} trades is not asked for more`);

const limited = readVillage('ayn', 40, [40], 2);
ok(limited.tradesWanted === 2, `the trades asked for stop at what the ground suits: ${limited.tradesWanted}`);

const effect = spreadEffect(45, 0.8, 1, 0.8, 0.8, thin, 24);
ok(effect.monthlyIfSpread >= 24 && effect.clearsLineIfSpread, `a crowded tradesman would clear the line if spread: ${effect.monthlyIfSpread}`);
const alreadyClear = spreadEffect(70, 0.9, 1, 0.9, 0.2, rich, 24);
ok(!alreadyClear.clearsLineIfSpread, 'a man already over the line is not counted as lifted');
ok(crowdTerm(0) === 1 && crowdTerm(0.5) < 0.55, 'the crowding term halves pay at half the village');
ok(CAPACITY.minTrades === 4 && CAPACITY.menPerTrade === 3, 'the authored rule is a floor of four trades, then one per three men');

console.log(failed === 0 ? '\nALL PASSED' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
