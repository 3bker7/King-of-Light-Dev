// V3.54 — confirmation: no treatment / treatment message without a
// built, operating (staffed, non-degraded) clinic, and no eating /
// drinking / clothes without a real source. Positive controls prove
// the real chain still works (a staffed clinic treats; a real shop
// feeds). Run: bun tests/v354-clinic-shop-confirmation-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
import { processDayRolloverPeople } from '../src/game/people';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const lcg = (s0: number) => { let s = s0; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; };
const injured = (id: number) => ({
  ...template, id, spouseId: null, jobCubeId: null, jobThemeId: null, employerId: null,
  wealth: 50, memories: [], needHistory7: [80,80,80,80,80,80,80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - 360,
  illness: { diseaseId: 'work_injury' as const, contractedMonth: TM - 1, monthsSick: 1, stage: 2 as const, treatedMonths: 0, origin: 'work' as const },
});
const slice = (citizens: any[], cubes: any[]) => ({
  citizens, cubes, population: citizens.length, gold: 1000,
  citizenWealth: citizens.reduce((s, c) => s + c.wealth, 0),
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 }, peoplesBank: fresh.peoplesBank,
  ledger: [], day: 1, health: createEmptyHealthState(),
});
const clinicCube = (over: any = {}) => ({ ...fresh.cubes[0], id: 0, owner: 'player' as const, themeId: 'clinic' as const, secondThemeId: null, degraded: false, ...over });

// No clinic: zero treatment, zero medicine, zero fees, complaint counted.
{
  const res = runHealthPass(slice(Array.from({ length: 10 }, (_, i) => injured(i + 1)), []) as any, TM, new Set(), lcg(7));
  check('no clinic: treated=0, medicine=0, fees=0', res.stats.treated === 0 && res.stats.medicineUsed === 0 && res.stats.feesCollected === 0, JSON.stringify(res.stats));
  check('no clinic: untreated complaint counted', (res.stats as any).untreatedNoClinic >= 10);
}
// Built but UNSTAFFED clinic: still no treatment (not operating).
{
  const res = runHealthPass(slice(Array.from({ length: 10 }, (_, i) => injured(i + 1)), [clinicCube()]) as any, TM, new Set(), lcg(7));
  check('unstaffed clinic: treated=0', res.stats.treated === 0, JSON.stringify(res.stats));
}
// Degraded clinic even if staffed: no treatment.
{
  const res = runHealthPass(slice(Array.from({ length: 10 }, (_, i) => injured(i + 1)), [clinicCube({ degraded: true })]) as any, TM, new Set(['0:0']), lcg(7));
  check('degraded clinic: treated=0', res.stats.treated === 0, JSON.stringify(res.stats));
}
// Positive control: built + staffed + operating clinic really treats.
{
  const res = runHealthPass(slice(Array.from({ length: 10 }, (_, i) => injured(i + 1)), [clinicCube()]) as any, TM, new Set(['0:0']), lcg(7));
  check('staffed clinic: treated>0 (real chain works)', res.stats.treated > 0, JSON.stringify(res.stats));
}
// No treatment message anywhere when treated=0: away report + advisor gates.
{
  check('away report treatment line gated on treated>0', /report\.health\.treated > 0/.test(read('src/components/AwayReport.tsx')));
  check('advisor sick-no-clinic complaint from 1 patient', /sick >= 1 && !clinicBuilt/.test(read('src/game/advisor.ts')));
}
// No shop/source: nothing eaten or drunk; complaint instead.
{
  const warehouse = { ...fresh.warehouse, crops: 100, water: 50 };
  const res: any = processDayRolloverPeople([], { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('no source: food+water untouched, hunger+complaint', res.warehouse.crops === 100 && res.warehouse.water === 50 && res.hungerFlag === true && typeof res.sourceComplaintAr === 'string');
  const cube = (themeId: any, over: any = {}) => ({ ...fresh.cubes[0], id: 0, owner: 'player', themeId, secondThemeId: null, degraded: false, ...over });
  const ok: any = processDayRolloverPeople([cube('shop'), { ...cube('well'), id: 1 }] as any, { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('real shop+well: food+water consumed, no complaint', ok.warehouse.crops < 100 && ok.warehouse.water < 50 && !ok.sourceComplaintAr);
  const deg: any = processDayRolloverPeople([cube('shop', { degraded: true }), { ...cube('well', { degraded: true }), id: 1 }] as any, { ...warehouse }, 10, 50, 1, 0, fresh.citizens, 0);
  check('degraded shop+well: nothing consumed', deg.warehouse.crops === 100 && deg.warehouse.water === 50);
}
// Clothes/drink spending gates stay pinned to real stocked venues.
{
  const spending = read('src/game/spending.ts');
  check('clothes only from stocked clothing shop', spending.includes("s.themeId !== 'clothing_shop'") && spending.includes('store.clothes <= 0'));
  check('cafe drink only from stocked venue', spending.includes('store.drink <= 0'));
}
check('version is V3.54 or later', /V3\.(5[4-9]|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
