// V3.486 — detail-text slice 4 (Instinct V3.483: longest block
// 77 words, investment financing repeated 7 places): every
// investment explanation line under 12 words, facts kept.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { citizenInvestmentFinancingProjectContractView } from '../src/game/citizenInvestmentView';
import { investmentFundingView, investmentContractView } from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  if (c) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp', GAME_VERSION);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const checkLines = (name: string, lines: string[]) => {
  ok(lines.length > 0, `${name} lines present`, String(lines.length));
  for (const line of lines) {
    ok(words(line) < 12, `${name} line under 12`, `${words(line)}: ${line}`);
  }
};

const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
console.log('simulation population', sim.citizens.length, 'satisfaction', sim.satisfaction);
ok(sim.citizens.length > 0, 'one-minute simulation ran');

const view = citizenInvestmentFinancingProjectContractView(sim as never);
checkLines('investment', view.linesAr);
for (const row of view.requests) {
  checkLines('request', (row as { linesAr?: string[] }).linesAr ?? [row.lineAr]);
  checkLines('funding', (row as { fundingLinesAr?: string[] }).fundingLinesAr ?? [row.fundingLineAr]);
  checkLines('blockers', row.approvalBlockersAr);
}
for (const row of view.contracts) {
  checkLines('contract', (row as { linesAr?: string[] }).linesAr ?? [row.lineAr]);
}
checkLines('funding view', (investmentFundingView({
  landPrice: 100, projectCost: 200, reserveGold: 30,
  workingCapitalGold: 40, planTotal: 370, selfContribution: 195, grantAsk: 105,
} as never) as { linesAr?: string[] }).linesAr ?? []);
for (const kind of ['qard', 'istisna', 'musharaka', 'rich_musharaka']) {
  const c = investmentContractView({
    kind, status: 'active', paidGold: 10, outstandingGold: 90,
    deferredMonths: 1, sharePct: 20, amountGold: 100, marginGold: 10,
  } as never) as { linesAr?: string[] };
  checkLines(`contract ${kind}`, c.linesAr ?? []);
}

console.log(`${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
