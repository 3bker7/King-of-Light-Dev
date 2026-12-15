/**
 * Do the two new mechanisms compound, and what stops them?
 *
 * This is the mechanisms' own harness, not the game: a closed kingdom with a fixed land base, a fixed number of
 * dwellings and a fixed number of jobs, run for a hundred and twenty years. It answers two questions the owner asked:
 * does growth accumulate instead of adding a fixed step a day, and does the gate explain where a kingdom stops?
 */
import { drawBirths, crudeBirthRate, type FertilityHousehold } from '../src/ai/noor-brain/economy/EconomyFertility';
import { authoriseBirths, type KingdomCapacity } from '../src/ai/noor-brain/economy/EconomyBirthAuthorisation';

interface World {
  land: number;
  foodPerLand: number;
  dwellings: number;
  peoplePerDwelling: number;
  jobs: number;
}

function run(world: World, years = 120, label = '') {
  let people: { personId: number; age: number }[] = [];
  for (let i = 0; i < 80; i++) people.push({ personId: 1000 + i, age: 18 + (i % 40) });
  let nextId = 5000;
  let birthsTotal = 0;
  let deathsTotal = 0;
  const causes: Record<string, number> = {};
  const trace: string[] = [];

  for (let year = 1; year <= years; year++) {
    const byHouse = new Map<number, { personId: number; age: number }[]>();
    people.forEach((p, i) => {
      const h = Math.floor(i / 5);
      const list = byHouse.get(h) ?? [];
      list.push(p);
      byHouse.set(h, list);
    });
    const households: FertilityHousehold[] = [];
    for (const [h, members] of byHouse) {
      const adults = members.filter((m) => m.age >= 16 && m.age <= 45);
      households.push({
        householdId: h,
        eligible: adults.map((a) => ({ personId: a.personId, ageYears: a.age })),
        netAssets: 120,
        annualKeep: 60,
        foodSecurity: 1,
        freeRooms: 1,
        reserveMonths: 12,
        dependencyRatio: members.filter((m) => m.age < 16).length / Math.max(1, adults.length),
      });
    }

    const drawn = drawBirths('K', year, households);

    const histogram = new Array(91).fill(0);
    for (const p of people) if (p.age <= 90) histogram[p.age]++;
    const capacity: KingdomCapacity = {
      foodAvailable: world.land * world.foodPerLand,
      foodPerPersonYear: 1,
      population: people.length,
      freeDwellings: Math.max(0, world.dwellings - Math.ceil(people.length / world.peoplePerDwelling)),
      peoplePerDwelling: world.peoplePerDwelling,
      waterAvailable: world.land * world.foodPerLand * 2,
      waterPerPersonYear: 1,
      ageHistogram: histogram,
      projectedJobs15y: world.jobs,
      projectedJobsBasis: 'the jobs the land and the workshops support, held fixed',
    };

    const yearOut = authoriseBirths('K', year, drawn, capacity);
    for (const [k, v] of Object.entries(yearOut.refusedByCause)) causes[k] = (causes[k] ?? 0) + v;

    const born: { personId: number; age: number }[] = [];
    for (const d of yearOut.decisions) if (d.authorised) born.push({ personId: nextId++, age: 0 });
    birthsTotal += born.length;
    const before = people.length;
    people = people.map((p) => ({ ...p, age: p.age + 1 })).filter((p) => p.age <= 66);
    deathsTotal += before - people.length;
    people.push(...born);

    if (year % 10 === 0) {
      trace.push(
        `year ${String(year).padStart(3)}  people ${String(people.length).padStart(4)}  births ${String(born.length).padStart(3)}` +
          `  rate/1000 ${crudeBirthRate(born.length, people.length).toFixed(1).padStart(5)}` +
          `  refusals ${Object.entries(yearOut.refusedByCause).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`,
      );
    }
  }

  console.log(`\n=== ${label || 'kingdom'} ===`);
  for (const line of trace) console.log(line);
  console.log(`births ${birthsTotal}, deaths ${deathsTotal}, final population ${people.length}`);
  console.log(`refusals by cause over ${years} years: ${JSON.stringify(causes)}`);
}

run({ land: 40, foodPerLand: 6, dwellings: 60, peoplePerDwelling: 5, jobs: 150 }, 120, 'food the binding limit (land feeds 240)');
run({ land: 200, foodPerLand: 6, dwellings: 20, peoplePerDwelling: 5, jobs: 400 }, 120, 'housing the binding limit (100 people fit)');
run({ land: 200, foodPerLand: 6, dwellings: 400, peoplePerDwelling: 5, jobs: 40 }, 120, 'work the binding limit (40 jobs)');
