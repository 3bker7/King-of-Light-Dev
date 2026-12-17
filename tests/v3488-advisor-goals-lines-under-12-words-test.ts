// V3.488 — detail-text slice 6: advisor/mizan/goals/elections/
// identity/referral/clothing-fish/kingdom-path/monthly-report
// explanation lines under 12 words each, facts kept.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import {
  openGoalLines, monthlyRewardsView, loginDayHourView,
  claimPressFundingSpendView,
} from '../src/game/openGoals';
import { levelXpUnlockView } from '../src/game/personalGoals';
import { describeKingdomIdentityAr, describeDependenceAr, auditDependenceNetwork } from '../src/game/kingdomIdentity';
import { describeKingdomPath } from '../src/game/pathMemory';
import { deriveIngobiaElection } from '../src/game/ingobiaLore';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const checkLines = (name: string, lines: string[]) => {
  const flat = lines.flatMap((l) => l.split('\n'));
  ok(flat.length > 0, `${name} lines present`, String(flat.length));
  for (const line of flat) {
    ok(words(line) < 12, `${name} line under 12`, `${words(line)}: ${line}`);
  }
};

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

checkLines('advisor diagnosis', advisorDiagnosisRouteFixView(sim).linesAr);
checkLines('open goals', openGoalLines(sim.openGoals, 3));
checkLines('monthly rewards', monthlyRewardsView(sim.openGoals, 3, T).linesAr);
checkLines('login hour', loginDayHourView(sim.openGoals, 30 * 60000, T).linesAr);
checkLines('claim press', claimPressFundingSpendView(sim.openGoals, sim.citizens.length, 10000, 1000, false, 0, T).linesAr);
checkLines('level xp', levelXpUnlockView(sim).linesAr);
for (const path of ['sustenance', 'craft', 'trade'] as const) {
  checkLines(`identity ${path}`, [describeKingdomIdentityAr(path, { sustenance: 0.2, craft: 0.3, trade: 0.5 })]);
}
checkLines('dependence', [describeDependenceAr(auditDependenceNetwork([], []))]);
checkLines('kingdom path', [describeKingdomPath(sim.kingdomPath)]);
const election = deriveIngobiaElection(sim);
checkLines('election', election.electionAr);
checkLines('revolt', [election.revoltRiskAr]);
const pulse = deriveMaterialChainPulse(sim);
checkLines('chain authority', [pulse.authorityLineAr]);
for (const chain of pulse.chains) checkLines(`chain ${chain.id}`, [chain.lineAr]);

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
