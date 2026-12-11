// V3.17 — no treatment (and no treatment message) without a built,
// operating clinic. Untreated medicine-requiring cases stay / worsen
// and complain; they are never reported as clinic-treated.
// Run: bun tests/v317-no-clinic-no-treatment-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
import { applyMonthlyInstitutions } from '../src/game/institutions';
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

// No clinic at all: nobody treated, nobody "recovered" from a
// medicine-requiring injury inside its duration, all still sick/waiting.
{
  const citizens = Array.from({ length: 20 }, (_, i) => injured(i + 1));
  const res = runHealthPass(slice(citizens, []) as any, TM, new Set(), lcg(7));
  check('no clinic: treated = 0', res.stats.treated === 0, String(res.stats.treated));
  check('no clinic: no fake recovery from medicine-requiring injury', res.stats.recovered === 0, String(res.stats.recovered));
  check('no clinic: injured stay sick (or nominated dead), not healed',
    res.state.citizens.filter((c: any) => c.illness).length >= 19);
  check('no clinic: waiting/complaint counted', (res.stats as any).untreatedNoClinic >= 20, JSON.stringify(res.stats));
  check('no clinic: no medicine used, no fees', res.stats.medicineUsed === 0 && res.stats.feesCollected === 0);
}
// Clinic built but unstaffed/degraded: still no treatment.
{
  const cube = { ...fresh.cubes[0], id: 0, owner: 'player' as const, themeId: 'clinic' as const, secondThemeId: null, degraded: true };
  const citizens = Array.from({ length: 5 }, (_, i) => injured(i + 1));
  const res = runHealthPass(slice(citizens, [cube]) as any, TM, new Set(['0:0']), lcg(11));
  check('degraded clinic: treated = 0', res.stats.treated === 0);
  const after = applyMonthlyInstitutions([injured(1)] as any, [cube] as any, TM);
  check('degraded clinic: no monthly +1 health gift', after[0].attrs.health === 55, String(after[0].attrs.health));
}
// Away report: treatment line only when someone was really treated.
{
  const away = read('src/components/AwayReport.tsx');
  check('away report hides clinic-treatment line when treated=0',
    /report\.health\.treated > 0/.test(away));
}
// Advisor complains from the first untreated sick citizen, not only 3+.
{
  const advisor = read('src/game/advisor.ts');
  check('advisor: sick + no clinic complaint from 1 patient',
    /sick >= 1 && !clinicBuilt/.test(advisor));
}
check('version V3.17', read('src/game/updateGuard.ts').includes("'V3.17'") && read('index.html').includes('V3.17'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
