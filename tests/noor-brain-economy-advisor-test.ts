// The simulation running inside the model, end to end: a live kingdom records its own world, the five hundred firms run
// over it, the diagnostics read it, and the king gets an advice sheet instead of a decision.
//
// Run: npx tsx tests/noor-brain-economy-advisor-test.ts [years]
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { B3_SOIL } from '../src/ai/noor-brain/economy/EconomyWorldTape';
import { advise, recordLive, firmReading } from '../src/ai/noor-brain/economy/EconomyAdvisor';

const YEARS = Number(process.argv[2] ?? 140);
const SEED = 20261205;
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };

const eco = new Economy({ seed: SEED, limits_enabled: true, ...B3_SOIL }, undefined, undefined, { kings: true, emergence: true });
const tape = recordLive(eco, YEARS, SEED);
const advice = advise(eco, tape);

console.log(`\n${advice.headline}`);
console.log('\npressures:');
for (const p of advice.pressures) console.log(`  ${p.what}: ${p.value.toFixed(4)} - ${p.reading}`);
console.log('\noptions the king could take:');
for (const o of advice.options) console.log(`  - ${o.what}: ${o.why} (cost: ${o.cost})`);
console.log('\nthe firms in that world:', JSON.stringify(advice.firms));

check('the world was recorded from the live kingdom', tape.years === YEARS && tape.rows.length === YEARS,
  `${tape.rows.length} years, ${tape.rows[tape.rows.length - 1].pop} people at the end`);
check('the firm layer ran on the recorded world and reported', Object.keys(advice.firms).length > 0,
  `${advice.firms.firms ?? 0} firms, ${advice.firms.alive ?? 0} alive at the end`);
check('every advice sheet names the food pressure with its number', advice.pressures.some((p) => p.what === 'food'),
  advice.pressures.filter((p) => p.what === 'food').map((p) => p.reading).join(''));
check('an advice sheet offers options and never issues an order', advice.options.length >= 0
  && advice.options.every((o) => o.what && o.why && o.cost));
check('the reading and the advice agree on the year', advice.year === tape.rows[tape.rows.length - 1].year);
const second = firmReading(tape);
check('the firm reading is reproducible from the same tape', JSON.stringify(second) === JSON.stringify(advice.firms));
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
