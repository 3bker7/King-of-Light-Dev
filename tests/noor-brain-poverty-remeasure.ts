// The poverty counter, the household gap and the age structure, measured on the model's own town under two demographic
// settings: the town's own (mortalityScale 1, the fertility module's own baseline) and PRE_INDUSTRIAL (mortalityScale 3.5,
// fertilityBaseline 3, economy/EconomyDemography.ts).
//
// Run: npx tsx tests/noor-brain-poverty-remeasure.ts
//
// WHY IT EXISTS. Every poverty and relief number in the model's notes was taken in a town running nine or ten births and
// eighteen deaths per thousand, which is a town quietly dying. Those numbers are not comparable with a town that grows.
// This file re-takes them so the two can be read side by side, and it is the counter every later poverty figure must use.
//
// WHAT "POOR" MEANS HERE, exactly. A household with a living head is poor when the head's year of work, twelve months of
// his trade's livelihood, is less than twelve months of the household's own keep (monthlyCost: MOUTH_SILVER per mouth plus
// the roof). That is the model's own rule for what a household cannot carry, not a new line drawn for this file. Persons in
// such a household are counted as persons living on too little; a person in no household is counted separately, because his
// poverty is not a household's.
import { runKingdom } from '../src/ai/noor-brain/Kingdom';
import { livelihoodOf } from '../src/ai/noor-brain/Life';
import { monthlyCost } from '../src/ai/noor-brain/Household';

const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

function count(k: any) {
  const alive = k.people.filter((p: any) => p.alive);
  const liveIds = new Set(alive.map((p: any) => p.rec.id));
  let personsInHouses = 0, personsPoor = 0, poorHouses = 0, housesWithHead = 0, gapSilver = 0;
  for (const h of k.houses) {
    const head = alive.find((p: any) => p.rec.id === h.head);
    if (!head) continue;
    housesWithHead++;
    const persons = h.children.filter((c: number) => liveIds.has(c)).length + 1 + (h.wife !== null && liveIds.has(h.wife) ? 1 : 0);
    personsInHouses += persons;
    const income = livelihoodOf(head.rec) * 12;
    const keep = monthlyCost(h) * 12;
    if (income < keep) { poorHouses++; personsPoor += persons; gapSilver += keep - income; }
  }
  const noHouse = alive.filter((p: any) => p.hid === null || p.hid === undefined).length;
  const personYears = k.years.reduce((s: number, y: any) => s + y.pop, 0);
  const ages: number[] = k.ages;
  const kids = ages.filter((a) => a < 15).length, old = ages.filter((a) => a >= 65).length, work = ages.filter((a) => a >= 15 && a < 65).length;
  return {
    end: k.endPop, births: (k.births / personYears) * 1000, deaths: (k.deaths / personYears) * 1000,
    houses: housesWithHead, personsInHouses, noHouse,
    poorHouseShare: housesWithHead ? (poorHouses / housesWithHead) * 100 : 0,
    poorPersonShare: personsInHouses ? (personsPoor / personsInHouses) * 100 : 0,
    gapSilver,
    belowEssentials: k.audit.belowEssentials, aidGiven: k.audit.aidGiven, ruinedAfter: k.audit.ruinedAfter, ruined: k.ruined,
    dependents: work ? (kids + old) / work : NaN, oldShare: ages.length ? (old / ages.length) * 100 : 0,
  };
}

const settings = [
  { label: 'town as it was (mortalityScale 1, module baseline)', o: {} },
  { label: 'PRE_INDUSTRIAL (mortalityScale 3.5, baseline 3)', o: { mortalityScale: 3.5, fertilityBaseline: 3 } },
];
for (const n of [200, 500]) {
  const seeds = n === 200 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] : [1, 2, 3, 4, 5, 6];
  for (const s of settings) {
    const rows = seeds.map((seed) => count(runKingdom({ seed, n, years: 80, hardship: true, memory: true, kinAid: true, growth: 'fertility', ...s.o } as any)));
    console.log(`\nn=${n}  ${s.label}  seeds ${seeds.length}`);
    console.log(`  end pop ${med(rows.map((r) => r.end)).toFixed(0)} | births ${med(rows.map((r) => r.births)).toFixed(1)}/1000 | deaths ${med(rows.map((r) => r.deaths)).toFixed(1)}/1000`);
    console.log(`  houses with a living head ${med(rows.map((r) => r.houses)).toFixed(0)} | persons in them ${med(rows.map((r) => r.personsInHouses)).toFixed(0)} | alive in no household ${med(rows.map((r) => r.noHouse)).toFixed(0)}`);
    console.log(`  poor houses ${med(rows.map((r) => r.poorHouseShare)).toFixed(1)}% | persons living on too little ${med(rows.map((r) => r.poorPersonShare)).toFixed(1)}% (mean ${mean(rows.map((r) => r.poorPersonShare)).toFixed(1)}, range ${Math.min(...rows.map((r) => r.poorPersonShare)).toFixed(1)}-${Math.max(...rows.map((r) => r.poorPersonShare)).toFixed(1)}) | gap ${med(rows.map((r) => r.gapSilver)).toFixed(0)} silver a year`);
    console.log(`  household-years with the purse under zero ${med(rows.map((r) => r.belowEssentials)).toFixed(0)} | kin aid given ${med(rows.map((r) => r.aidGiven)).toFixed(0)} | ruined after aid ${med(rows.map((r) => r.ruinedAfter)).toFixed(0)} | ruined ${med(rows.map((r) => r.ruined)).toFixed(0)}`);
    console.log(`  dependents per worker ${med(rows.map((r) => r.dependents)).toFixed(2)} | share of the living aged 65 and over ${med(rows.map((r) => r.oldShare)).toFixed(1)}%`);
  }
}
