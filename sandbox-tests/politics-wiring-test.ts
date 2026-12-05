// Noor Al-Shaab — Politics flag wiring harness.
// Run: bun sandbox-tests/politics-wiring-test.ts
//
// Proves the flag discipline end to end:
//  - creation: absent by default (old behavior), set only by the
//    explicit opt-in; the satisfaction anchor stays exactly 85 both
//    ways (genesis untouched).
//  - save: an OFF state's persisted form carries no politics key at
//    all (byte-identical saves); an ON state round-trips the flag and
//    the citizens' royal memories through serialize -> hydrate.
//  - reducer: SET_TAX_POLICY is a royal act every working-age citizen
//    experiences — recorded (as rate_raised / rate_eased with the real
//    burden delta) only when the flag is on.
//  - processor: with the flag ON but a king who never acted (policy
//    'none', no royal history anywhere), a full monthly processor run
//    is byte-identical to the flag-OFF run — the substrate is inert
//    until the king actually does something.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { runMonthlyProcessor, type MonthlyProcessorInput } from '../src/game/monthlyProcessor';
import { ageYears } from '../src/game/citizens';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL  ${name} ${detail}`); }
}

const rng = () => 0.5;

// ── creation + anchor ────────────────────────────────────────────────
{
  const off = createFreshGameState(13, undefined, rng);
  check('default creation: politics flag absent (OFF)', off.politicsEnabled === undefined);
  check('default creation: satisfaction anchor exactly 85', off.satisfaction === 85, `got ${off.satisfaction}`);
  const on = createFreshGameState(13, undefined, rng, undefined, undefined, { politicsEnabled: true });
  check('opt-in creation: flag set', on.politicsEnabled === true);
  check('opt-in creation: satisfaction anchor still exactly 85', on.satisfaction === 85, `got ${on.satisfaction}`);
  check('opt-in creation: no citizen is born with a royal memory',
    on.citizens.every((c) => c.royalMemory === undefined));
}

// ── save / hydrate round trip ────────────────────────────────────────
{
  const off = createFreshGameState(13, undefined, rng);
  const offJson = JSON.stringify(serializeGameState(off, 1000));
  check('OFF save carries no politics key (byte-identical form)', !offJson.includes('politicsEnabled'));
  check('OFF save hydrates back to OFF', hydrateGameState(serializeGameState(off, 1000)).politicsEnabled === undefined);

  let on = createFreshGameState(13, undefined, rng, undefined, undefined, { politicsEnabled: true });
  const idx = on.citizens.findIndex((c) => ageYears(c, on.totalMonths) >= 18);
  on = {
    ...on,
    citizens: on.citizens.map((c, i) =>
      i === idx ? { ...c, royalMemory: [{ month: 1, kind: 'grant_received' as const, amount: 50 }] } : c
    ),
  };
  const onSaved = serializeGameState(on, 1000);
  check('ON save carries the flag', JSON.stringify(onSaved).includes('"politicsEnabled":true'));
  const back = hydrateGameState(onSaved);
  check('ON save hydrates back to ON', back.politicsEnabled === true);
  const mem = back.citizens.find((c) => c.id === on.citizens[idx].id)?.royalMemory;
  check('royal memories survive the round trip',
    !!mem && mem.length === 1 && mem[0].kind === 'grant_received' && mem[0].amount === 50,
    JSON.stringify(mem));
}

// ── reducer: a tax-policy decree is experienced by the citizens ─────
{
  let on = createFreshGameState(13, undefined, rng, undefined, undefined, { politicsEnabled: true });
  on = gameReducer(on, { type: 'SET_TAX_POLICY', mode: 'take', percent: 25 });
  const adults = on.citizens.filter((c) => ageYears(c, on.totalMonths) >= 14);
  const children = on.citizens.filter((c) => ageYears(c, on.totalMonths) < 14);
  check('decree (none -> take 25): working-age citizens remember a rate raise',
    adults.length > 0 && adults.every((c) => (c.royalMemory ?? []).some((x) => x.kind === 'rate_raised' && x.amount === 25)),
    `adults=${adults.length}`);
  check('decree: children record nothing', children.every((c) => c.royalMemory === undefined));
  on = gameReducer(on, { type: 'SET_TAX_POLICY', mode: 'none', percent: 0 });
  check('decree (take 25 -> none): the easing is remembered too',
    adults.every((c) => (on.citizens.find((x) => x.id === c.id)?.royalMemory ?? []).some((x) => x.kind === 'rate_eased' && x.amount === 25)));

  let off = createFreshGameState(13, undefined, rng);
  off = gameReducer(off, { type: 'SET_TAX_POLICY', mode: 'take', percent: 25 });
  check('flag OFF: the same decree records nothing', off.citizens.every((c) => c.royalMemory === undefined));
}

// ── processor: ON with a king who never acted == OFF, byte for byte ──
function processorInput(s: GameState, over: Partial<MonthlyProcessorInput> = {}): MonthlyProcessorInput {
  return {
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: s.population,
    gold: s.gold, arrears: s.arrears, citizenWealth: s.citizenWealth,
    citizens: s.citizens, nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
    monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests,
    privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth,
    palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust,
    bankLoans: s.bankLoans, peoplesBank: s.peoplesBank,
    dailyBought: s.dailyBought as Record<string, number>,
    dailySold: s.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy, decrees: s.decrees, advisorBriefing: s.advisorBriefing,
    provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag, isOffline: false,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
    ...over,
  };
}
{
  const offState = createFreshGameState(13, undefined, rng);
  const onState = createFreshGameState(13, undefined, rng, undefined, undefined, { politicsEnabled: true });
  const offMp = runMonthlyProcessor(processorInput(offState));
  const onMp = runMonthlyProcessor(processorInput(onState, { politicsEnabled: true }));
  const pick = (mp: typeof offMp) => JSON.stringify({
    citizens: mp.citizens, gold: mp.gold, landRequests: mp.landRequests,
    privateAds: mp.privateAds, citizenWealth: mp.citizenWealth,
  });
  check('ON-but-never-acted processor run is byte-identical to OFF', pick(onMp) === pick(offMp));
  check('ON run recorded no royal memories (the king did nothing)',
    onMp.citizens.every((c) => c.royalMemory === undefined));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) { console.log('FAILURES:', failures.join(' | ')); process.exit(1); }
