// V3.1251 — owner: clinic treats people while it does not exist.
// No treatment, no healing, no treatment messages without a real
// standing staffed clinic; patients wait/deteriorate honestly.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const TM = 200;
const fresh: any = createFreshGameState(21);
const template = fresh.citizens[0];
const sick = (id: number, diseaseId: string, monthsSick = 1) => ({
  ...template, id, spouseId: null, jobCubeId: null, jobThemeId: null, employerId: null,
  wealth: 50, memories: [], needHistory7: [80,80,80,80,80,80,80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - 360,
  illness: { diseaseId, contractedMonth: TM - monthsSick, monthsSick, stage: 2, treatedMonths: 0, origin: 'environment' },
});
const slice = (citizens: any[], cubes: any[]) => ({
  citizens, cubes, population: citizens.length, gold: 1000,
  citizenWealth: citizens.reduce((s, c) => s + c.wealth, 0),
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 }, peoplesBank: fresh.peoplesBank,
  ledger: [], day: 1, health: createEmptyHealthState(),
});
const zero = () => 0; // most favourable dice: any healing path fires

// No clinic at all: cold, long flu, malnutrition — nobody heals.
for (const [name, disease, months] of [['cold','common_cold',1],['long flu','flu',9],['malnutrition','malnutrition',1]] as const) {
  const citizens = Array.from({ length: 10 }, (_, i) => sick(i + 1, disease, months));
  const res = runHealthPass(slice(citizens, []) as any, TM, new Set(), zero);
  ok(`no clinic ${name}: treated=0`, res.stats.treated === 0, String(res.stats.treated));
  ok(`no clinic ${name}: recovered=0`, res.stats.recovered === 0, String(res.stats.recovered));
}
// Clinic built but unstaffed: still nobody heals.
{
  const cube = { ...fresh.cubes[0], id: 0, owner: 'player', themeId: 'clinic', secondThemeId: null, degraded: false };
  const citizens = Array.from({ length: 10 }, (_, i) => sick(i + 1, 'common_cold'));
  const res = runHealthPass(slice(citizens, [cube]) as any, TM, new Set(), zero);
  ok('unstaffed clinic: recovered=0', res.stats.recovered === 0, String(res.stats.recovered));
}
// Operating clinic (staffed, standing, stocked): flu treated, cold can heal.
{
  const cube = { ...fresh.cubes[0], id: 0, owner: 'player', themeId: 'clinic', secondThemeId: null, degraded: false };
  const citizens = [...Array.from({ length: 5 }, (_, i) => sick(i + 1, 'flu')),
                    ...Array.from({ length: 5 }, (_, i) => sick(i + 11, 'common_cold'))];
  const res = runHealthPass(slice(citizens, [cube]) as any, TM, new Set(['0:0']), zero);
  ok('operating clinic: flu treated', res.stats.treated >= 5, String(res.stats.treated));
  ok('operating clinic: healing happens', res.stats.recovered > 0, String(res.stats.recovered));
}
// Visual: patients only walk to a staffed, standing clinic.
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('visual clinic spots require staffed standing clinic',
  /entry\.themeId === 'clinic' && !c\.degraded && staffedSlots\.has/.test(people));
// Advisor tells the player to build a clinic when sick and none built.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor: build clinic advice', /sick >= 1 && !clinic\.built/.test(advisor) && advisor.includes('ابنِ عيادة'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1251, GAME_VERSION);
let sim: any = fresh; const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31251 ok ${pass}/${pass}`);
if (fail) process.exit(1);
