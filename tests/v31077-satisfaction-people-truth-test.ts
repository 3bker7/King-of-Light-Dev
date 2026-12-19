// V3.1077 — owner screenshot 2026-12-19: kingdom satisfaction 1,
// Salma personal 21/100 and "happy" at water 0. Kingdom satisfaction
// must be the people's own satisfaction (needs + mood + opinion),
// and a happy memory must not lift anyone over a missing basic need.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenSatisfactionView } from '../src/game/needs';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

const s: any = createFreshGameState(42);
// Reproduce the screenshot's face values: food 100, water 0,
// housing 100, entertainment 85, mood +60, feeling +20.
s.needs = { food: 100, water: 0, housing: 100, entertainment: 85 };
const salma = {
  ...s.citizens[0], homeCubeId: s.cubes.find((c: any) => c.themeId === 'house')?.id ?? 1,
  hotelCubeId: null, opinionOfKing: 100,
  memories: [{ kind: 'child_born', month: s.totalMonths }],
};
const view = citizenSatisfactionView(salma, s, 60);
ok('screenshot inputs reproduced', view.foodScore >= 0 && view.waterScore === 0 && view.housingScore === 100, JSON.stringify(view));
ok('happy memory cannot beat zero water', view.personalScore <= 1, `personal=${view.personalScore}`);
ok('effective feeling declared, not raw +20', (view as any).effectiveFeelingDelta === view.personalScore - Math.min(1, Math.round(0.45 * view.foodScore + 0.2 * view.housingScore + 0.15 * view.entertainmentScore)) || (view as any).effectiveFeelingDelta <= 0, JSON.stringify(view));
ok('cap reason named under 12 words', typeof (view as any).capReasonAr === 'string' && (view as any).capReasonAr.split(/\s+/).length < 12 && /ماء/.test((view as any).capReasonAr), String((view as any).capReasonAr));

// Kingdom = mean of the people's personal scores when registry known.
const thirstyCubes = s.cubes.map((c: any) => c.themeId === 'well' || c.secondThemeId === 'well'
  ? { ...c, themeId: null, secondThemeId: null } : c);
const people = s.citizens.map((c: any) => ({ ...c, opinionOfKing: 100, memories: [{ kind: 'child_born', month: s.totalMonths }] }));
const kingdom = computeNeedsAndSatisfaction(thirstyCubes, { ...s.warehouse, water: 0 }, people.length, false, 0, people, s.totalMonths);
ok('kingdom thirst is low like its people', kingdom.satisfaction <= 1, `kingdom=${kingdom.satisfaction} needs=${JSON.stringify(kingdom.needs)}`);

// Healthy control: with basics present, mood/opinion visibly move the
// kingdom number (it is people's happiness/opinion, not services only).
const healthyPeople = people.map((c: any) => ({ ...c, opinionOfKing: 100 }));
const sadPeople = people.map((c: any) => ({ ...c, opinionOfKing: -100, memories: [{ kind: 'fell_ill', month: s.totalMonths }] }));
const happyKingdom = computeNeedsAndSatisfaction(s.cubes, s.warehouse, healthyPeople.length, false, 0, healthyPeople, s.totalMonths);
const sadKingdom = computeNeedsAndSatisfaction(s.cubes, s.warehouse, sadPeople.length, false, 0, sadPeople, s.totalMonths);
ok('opinion/mood move kingdom satisfaction', happyKingdom.satisfaction > sadKingdom.satisfaction, `${happyKingdom.satisfaction} vs ${sadKingdom.satisfaction}`);

// Face: card shows effective feeling + cap reason; top bar names people.
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
const top = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
ok('card shows effective feeling', /effectiveFeelingDelta/.test(card));
ok('card shows cap reason', /capReasonAr/.test(card));
ok('top bar says people satisfaction', /رضا الناس/.test(top));

ok('version bumped', parseFloat(GAME_VERSION.slice(1)) >= 3.1077, GAME_VERSION);

// One-minute simulation stays bounded.
let sim: any = createFreshGameState(42);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100, String(sim.satisfaction));

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31077 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
