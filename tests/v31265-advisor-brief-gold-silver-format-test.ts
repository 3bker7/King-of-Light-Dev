// V3.1265 — advisor brief amount display (Instinct live: «+455.115
// ذهب» three decimals on the player's face). Units in code: 1 gold =
// 100 silver, 2 copper = 1 silver (silver.ts), so 455.115 gold is
// exactly 455 gold + 11.5 silver — half-silver precision is real and
// must survive display. formatGoldAmountAr rounds to whole silver
// and would lose it, so the brief gets its own display formatter.
// Display only: e.amount, sums and the ledger are untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as adv from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const fmt = (adv as any).formatAdvisorBriefGoldAr as
  ((gold: number) => string) | undefined;
const src = readFileSync('src/game/advisor.ts', 'utf8');

ok('formatter exists', typeof fmt === 'function');
ok('both brief paths use it', (src.match(/formatAdvisorBriefGoldAr\(/g) ?? []).length >= 5,
  `uses=${(src.match(/formatAdvisorBriefGoldAr\(/g) ?? []).length}`);
ok('no raw signed total with ذهب left', !/signed\((g\.total|restTotal|rest\.reduce)/.test(src));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1265, GAME_VERSION);
if (fmt) {
  ok('half-silver example exact', fmt(455.115) === '+455 ذهب و11.5 فضة', fmt(455.115));
  ok('no three decimals', !/\d\.\d{3}/.test(fmt(455.115)), fmt(455.115));
  ok('whole gold stays whole', fmt(455) === '+455 ذهب', fmt(455));
  ok('negative half-silver', fmt(-12.035) === '-12 ذهب و3.5 فضة', fmt(-12.035));
  ok('silver only', fmt(0.115) === '+11.5 فضة', fmt(0.115));
  ok('zero', fmt(0) === '0 ذهب', fmt(0));
  ok('float noise cleaned', fmt(0.1 + 0.2) === '+30 فضة', fmt(0.1 + 0.2));
}

// Ledger entries: two trade rows summing to 455.115 + one negative.
const ledger: any[] = [
  { id: 'a', day: 5, kind: 'trade', labelAr: 'تجارة', amount: 400.06, amountSilver: 40006 },
  { id: 'b', day: 5, kind: 'trade', labelAr: 'تجارة', amount: 55.055, amountSilver: 5505.5 },
  { id: 'c', day: 5, kind: 'upkeep', labelAr: 'صيانة', amount: -12.035, amountSilver: -1203.5 },
];
const before = JSON.stringify(ledger);
const derived = adv.deriveDailyBriefingFromRecords({ day: 5, ledger, marketStory: [] });
const dText = derived.events.map((e) => e.textAr).join(' | ');
ok('saved-records brief formatted', dText.includes('تجارة: +455 ذهب و11.5 فضة (2 حركات)'), dText);
ok('saved-records negative formatted', dText.includes('صيانة: -12 ذهب و3.5 فضة'), dText);
ok('no three decimals in saved brief', !/\d\.\d{3}/.test(dText), dText);
ok('ledger untouched by formatting', JSON.stringify(ledger) === before);
ok('sum unchanged', Math.abs(ledger[0].amount + ledger[1].amount - 455.115) < 1e-9);

// Live brief path (computeDailyBriefing) with the same ledger.
const s: any = createFreshGameState(7);
const live = adv.computeDailyBriefing({
  day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: s.gold,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy, citizenWealth: s.citizenWealth,
  ledger, marketStory: [], births: 0, arrivals: 0, emigrated: 0,
  villagesJoined: [], wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0, bankLoans: [],
  inflationIndex: 100, pendingArrivals: 0, totalMonths: 1,
  chains: s.chains, peoplesBank: s.peoplesBank,
  palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
  playerLevel: 9,
} as never);
const lText = live.events.map((e) => e.textAr).join(' | ');
ok('live brief formatted', lText.includes('تجارة: +455 ذهب و11.5 فضة (2 حركات)'), lText);
ok('live brief negative formatted', lText.includes('صيانة: -12 ذهب و3.5 فضة'), lText);
ok('live and saved agree', dText.includes('+455 ذهب و11.5 فضة') === lText.includes('+455 ذهب و11.5 فضة'));
ok('ledger still untouched', JSON.stringify(ledger) === before);

// 60-tick simulation: formatting reads never move money.
let sim: any = createFreshGameState(7);
const goldBefore = sim.gold;
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
if (fmt) for (let i = 0; i < 60; i++) fmt(455.115 - i * 0.005);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
ok('60 ticks: gold finite', Number.isFinite(sim.gold), `${goldBefore}->${sim.gold}`);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31265 ok ${pass}/${pass}`);
if (fail) process.exit(1);
