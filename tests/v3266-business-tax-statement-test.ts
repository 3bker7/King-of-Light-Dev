// V3.266 — business tax carries a per-project statement: due
// (8 + 2 per actual employee), compliance, collected, uncollected,
// and the owner's protected reserve. Numbers come from settlement.
import { readFileSync } from 'node:fs';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { serializeGameState } from '../src/game/save';
import { sanitizeProjectTaxStatements } from '../src/game/privateLand';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, MonthlyProcessorInput } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

function fixture(ownerWealth: number): { s: GameState; cubeId: number } {
  const base = createFreshGameState(13);
  const owner = base.citizens[0];
  const cube = base.cubes.find((c) => c.owner === 'player' && c.themeId === null)!;
  const cubes = base.cubes.map((c) =>
    c.id === cube.id
      ? { ...c, themeId: 'farm' as const, privateOwnerId: owner.id }
      : c
  );
  const citizens = base.citizens.map((c, i) => {
    if (c.id === owner.id) return { ...c, wealth: ownerWealth };
    if (i === 1 || i === 2)
      return { ...c, employerId: owner.id, jobCubeId: cube.id, jobThemeId: 'farm' as const };
    return c;
  });
  return { s: { ...base, cubes, citizens }, cubeId: cube.id };
}

function runProcess(s: GameState) {
  const input: MonthlyProcessorInput = {
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: s.population,
    gold: s.gold, arrears: s.arrears, citizenWealth: s.citizenWealth,
    citizens: s.citizens, nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths, officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords, monthlyBusinessTax: s.monthlyBusinessTax,
    landRequests: s.landRequests, privateAds: s.privateAds,
    lastSpentMonth: s.lastSpentMonth, palaceOfPeople: s.palaceOfPeople,
    bankTrust: s.bankTrust, bankLoans: s.bankLoans,
    peoplesBank: s.peoplesBank, dailyBought: s.dailyBought as Record<string, number>,
    dailySold: s.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy, decrees: s.decrees,
    advisorBriefing: s.advisorBriefing, provinces: s.provinces,
    camp: s.camp, provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag, isOffline: true,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery,
    inheritanceTrusts: s.inheritanceTrusts, chains: s.chains,
    populationLedger: s.populationLedger, salarySystem: s.salarySystem,
    treasurySilver: s.treasurySilver, minimumWageGold: s.minimumWageGold,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
  };
  return runMonthlyProcessor(input);
}

// Rich owner: statement exists, formula and sums are exact.
{
  const { s, cubeId } = fixture(100000);
  const mp = runProcess(s);
  const rows = mp.lastMonthStats.projectTaxStatements ?? [];
  const row = rows.find((r) => r.cubeId === cubeId);
  ok(!!row, 'per-project statement recorded', JSON.stringify(rows));
  if (row) {
    ok(row.dueGold === 8 + row.employees * 2, 'due = 8 + 2 per employee',
      `${row.dueGold} employees=${row.employees}`);
    ok(row.compliancePercent >= 45 && row.compliancePercent <= 100,
      'compliance percent in real range', `${row.compliancePercent}`);
    ok(row.collectedGold + row.uncollectedGold === row.dueGold,
      'collected + uncollected = due',
      `${row.collectedGold}+${row.uncollectedGold} vs ${row.dueGold}`);
    ok(row.collectedGold <= Math.floor(row.dueGold * row.compliancePercent / 100) + 1,
      'collected never above compliant due', JSON.stringify(row));
    ok(row.reserveGold > 0, 'protected reserve named', `${row.reserveGold}`);
    ok(row.themeId === 'farm', 'project theme named', row.themeId);
  }
  ok(rows.reduce((a, r) => a + r.collectedGold, 0) ===
      (mp.lastMonthStats.projectLandTaxCollected ?? -1),
    'statement collected sums to project tax collected');
  ok(rows.reduce((a, r) => a + r.uncollectedGold, 0) ===
      (mp.lastMonthStats.projectTaxUncollected ?? -1),
    'statement uncollected sums to project tax uncollected');
}

// Owner at/below reserve: nothing collected, whole due uncollected,
// reserve still shown — never forced out of the reserve.
{
  const { s, cubeId } = fixture(0);
  const mp = runProcess(s);
  const row = (mp.lastMonthStats.projectTaxStatements ?? [])
    .find((r) => r.cubeId === cubeId);
  ok(!!row, 'broke-owner statement recorded');
  if (row) {
    ok(row.collectedGold === 0, 'nothing collected from reserve', JSON.stringify(row));
    ok(row.uncollectedGold === row.dueGold, 'whole due uncollected', JSON.stringify(row));
    ok(row.reserveGold > 0, 'reserve protected and shown', `${row.reserveGold}`);
  }
}

// Save round-trip preserves the statement; forged values are bounded.
{
  const { s } = fixture(100000);
  const mp = runProcess(s);
  const withStats: GameState = { ...s, lastMonthStats: mp.lastMonthStats };
  const restored = hydrateGameState(serializeGameState(withStats, Date.now()));
  ok(JSON.stringify(restored.lastMonthStats.projectTaxStatements) ===
      JSON.stringify(mp.lastMonthStats.projectTaxStatements),
    'statement survives save/load');
  // Direct sanitizer proof: a hand-edited save is rejected whole by
  // the integrity stamp, so forged rows are tested at the sanitizer.
  const clean = sanitizeProjectTaxStatements([{
    cubeId: 1, themeId: 'farm', ownerId: 1, employees: 2,
    dueGold: 12, compliancePercent: 999, collectedGold: 999,
    uncollectedGold: 999, reserveGold: -5,
  }, { cubeId: 'x', dueGold: 'y' }]) ?? [];
  ok(clean.length === 1, 'malformed statement rows dropped', JSON.stringify(clean));
  ok(clean[0]?.compliancePercent === 100, 'compliance clamped to 100');
  ok(clean[0]?.collectedGold === 12 && clean[0]?.uncollectedGold === 0,
    'collected clamped to due, uncollected derived', JSON.stringify(clean[0]));
  ok(clean[0]?.reserveGold === 0, 'reserve never negative');
}

// Player-facing statement + honest comment matching the formula.
{
  const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
  ok(inspector.includes('كشف ضريبة المشاريع الخاصة'), 'inspector shows tax statement');
  ok(inspector.includes('8 ذهب + 2 ذهب عن كل موظف'), 'inspector names formula');
  ok(inspector.includes('الامتثال'), 'statement names compliance');
  ok(inspector.includes('اتخصم فعلًا'), 'statement names collected');
  ok(inspector.includes('غير محصّل'), 'statement names uncollected');
  ok(inspector.includes('الاحتياطي المحمي'), 'statement names protected reserve');
  const mp = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
  ok(!mp.includes('5 gold per built'), 'stale 5-gold comment gone');
  ok(mp.includes('8 gold per built'), 'comment matches 8-gold base');
  ok(mp.includes('2 gold per actual employee'), 'comment matches per-employee tax');
  const save = readFileSync('src/game/save.ts', 'utf8');
  ok(save.includes('projectTaxStatements'), 'save sanitizer preserves statement');
}

console.log(`v3266-business-tax-statement ${pass}/${pass + fail}`);
if (fail) process.exit(1);
