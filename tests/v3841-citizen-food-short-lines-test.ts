// V3.841 — citizen food need/variety/effect facts were joined into
// visual lines past احمد's under-12 law (2026-12-17), and both
// panels swallowed the embedded line breaks.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';
const quarryCube = cubes.find((c) => c.owner === 'player' && c.id !== shopCube.id)!;
quarryCube.themeId = 'quarry';
const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const citizens = [
  mk({
    id: 1, householdId: 1, jobCubeId: quarryCube.id, jobThemeId: 'quarry',
    foodPantry: { fish: 2, crops: 2 } as Citizen['foodPantry'],
    needHistory7: [0, 0],
    attrs: { physical: 50, professional: 50, social: 50, health: 20, intelligence: 50 },
  }),
  mk({
    id: 2, householdId: 1, jobCubeId: shopCube.id, jobSlot: 0,
    jobThemeId: 'shop', needHistory7: [80],
  }),
  mk({
    id: 3, householdId: 2, birthMonth: MONTH - 10,
    foodPantry: { wheat: 1, fruit: 1, dates: 1, honey: 1, lamb: 1 } as Citizen['foodPantry'],
  }),
  mk({ id: 4, householdId: 3, birthMonth: MONTH - 65, needHistory7: [100, 100, 100] }),
];
const warehouse = {
  ...base.warehouse,
  fish: 60, crops: 60, wheat: 60, fruit: 60, dates: 60, honey: 60,
  lamb: 0, beef: 0, bread: 0, water: 0,
} as Warehouse;
const state = {
  ...base, cubes, citizens, warehouse,
  population: 4, totalMonths: MONTH, hungerFlag: false,
} as GameState;
const lockedCubes = cubes.map((c) => ({ ...c, themeId: null, secondThemeId: null }));

const views = [
  citizenFoodNeedVarietyEffectView(state),
  citizenFoodNeedVarietyEffectView(state, 1),
  citizenFoodNeedVarietyEffectView(state, 3),
  citizenFoodNeedVarietyEffectView(state, 4),
  citizenFoodNeedVarietyEffectView({ ...state, cubes: lockedCubes } as GameState, 4),
  citizenFoodNeedVarietyEffectView(
    { ...state, citizens: [], population: 0 } as GameState,
  ),
];
const allLines = views.flatMap((v) => v.linesAr);
check(allLines.every((l) => !l.includes('\n')),
  'no embedded breaks for panels to swallow',
  allLines.filter((l) => l.includes('\n')).slice(0, 2).join(' | '));
check(allLines.every((l) => words(l) < 12),
  'every visual line under 12 words',
  allLines.filter((l) => words(l) >= 12).slice(0, 3).join(' | '));
const text = views[1].linesAr.join(' ');
check(text.includes('الخصم الفعلي ثابت وحدة واحدة')
  && text.includes('ممكن تضيف أقل أو ما تضيفش')
  && text.includes('سجل أكله 2 يومين من آخر 7 أيام')
  && text.includes('بيتلخبط في متوسط طاقم شغله'),
  'flat deduction, capped bonus, record days, crew averaging kept');
check(views[3].linesAr.join(' ').includes('مالوش شغل حاليًا'),
  'jobless elder declared');
check(views[4].linesAr.join(' ').includes('مقفل ومش واصل لحد')
  && views[4].linesAr.join(' ').includes('تنوعه صفر'),
  'locked store and zero variety kept');
check(views[1].citizenNeedPerDay === 1.3 && views[1].citizenVarietyBonus === 15
  && views[1].detailedNeedTotal === 3.7 && views[1].actualDailyUnits === 4,
  'numbers unchanged');
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
const hud = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
check(card.includes('foodEffectView.linesAr.map((line, i)')
  && hud.includes('citizenFood.linesAr.map((line, i)'),
  'both panels key lines by index');

console.log(`v3841 citizen-food short lines: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
