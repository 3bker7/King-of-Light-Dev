// V3.1605 — leisure spending floored to whole gold in the
// business-signal reason: leisure prices settle in silver
// (hotel 15, restaurant 6, cafe 4, theater 3) and the monthly
// stat reports gold-equivalent, so one real hotel visit is
// 0.15 gold. computeBusinessSignals floored it, so proven
// spending under one gold raised no cafe signal at all, and
// 12.5 gold was named «12 ذهبًا» with the silver hidden.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1605, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31605-leisure-revenue-silver-test.ts'"));

function leisureSignal(leisureRevenue: number) {
  const state = createFreshGameState(99);
  state.totalMonths = 60;
  state.population = 30;
  const signals = computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: [],
    totalMonths: 60,
    lastMonthStats: { ...createZeroLastMonthStats(), leisureRevenue },
    staffedSlots: new Set<string>(),
  });
  return signals.find((s) => s.kind === 'leisure');
}

// One real hotel visit: 15 silver = 0.15 gold-equivalent.
const oneVisit = leisureSignal(0.15);
// Theme may redirect upstream (cafe -> tea farm) by the
// profitability gate; the leisure signal itself must exist.
ok('sub-gold leisure spending raises leisure signal',
  oneVisit !== undefined, JSON.stringify(oneVisit));
ok('sub-gold spending named in silver',
  Boolean(oneVisit?.reasonAr.includes('أنفقوا 15 فضة')),
  oneVisit?.reasonAr ?? 'no signal');
ok('sub-gold spending not zero gold',
  Boolean(oneVisit) && !oneVisit!.reasonAr.includes('0 ذهب'),
  oneVisit?.reasonAr ?? 'no signal');

// Seven hotel visits: 105 silver = 1.05 gold-equivalent.
const sevenVisits = leisureSignal(1.05);
ok('gold and silver both named',
  Boolean(sevenVisits?.reasonAr.includes('أنفقوا 1 ذهب و5 فضة')),
  sevenVisits?.reasonAr ?? 'no signal');

const bigger = leisureSignal(12.5);
ok('half gold named as silver',
  Boolean(bigger?.reasonAr.includes('أنفقوا 12 ذهب و50 فضة')),
  bigger?.reasonAr ?? 'no signal');

ok('no leisure spending, no signal', leisureSignal(0) === undefined);
ok('negative forged spending, no signal', leisureSignal(-5) === undefined);
ok('NaN forged spending, no signal', leisureSignal(NaN) === undefined);

for (const sig of [oneVisit, sevenVisits, bigger]) {
  if (!sig) continue;
  for (const line of sig.reasonAr.split('\n')) {
    ok('leisure line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
    ok('leisure line grammar gate passes', checkGrammar(line).pass, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31605 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
