// V3.2566 — advisor unemployment line production truth.
// Owner defect 2026-12-23: advisor ordered a shop while
// «معندناش موارد اصلا». First step and poverty line rank
// production before trade; unemployment line still armed
// shop at >=34% with stuck wheat/flour or no resources.
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2566', num(GAME_VERSION) >= 2566, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32566-advisor-unemployment-production-test.ts'"));

const unemploymentLine = (mutate: (s: any, input: any) => void) => {
  const s: any = createFreshGameState(Date.UTC(2026, 11, 24, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 25, wealthClass: 'unemployed',
    birthMonth: -360, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
      ? { ...c, secondThemeId: c.themeId === 'house'
          ? c.secondThemeId : null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false });
  s.warehouse = { ...s.warehouse, wheat: 0, flour: 0,
    crops: 0, bread: 0, fish: 0, fruit: 0, dates: 0,
    honey: 0, lamb: 0, beef: 0 };
  const input: any = {
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: {}, gold: s.gold, citizenWealth: 350,
    population: 14, satisfaction: s.satisfaction,
    warehouse: s.warehouse,
  };
  mutate(s, input);
  return computeAdvisorBriefing(input).lines.find((l) =>
    l.textAr.includes('بلا عمل') || l.textAr.includes('البطالة'));
};
const act = (l: any) => JSON.stringify(l?.action);
const wordsOk = (l: any) => !!l && l.textAr.split('\n')
  .every((x: string) => x.trim().split(/\s+/).length < 12);

ok('stuck wheat arms mill, not shop',
  act(unemploymentLine((_s, i) => { i.warehouse.wheat = 30; })) ===
    '{"type":"arm_theme","themeId":"mill"}');
ok('stuck flour arms bakery, not shop',
  act(unemploymentLine((_s, i) => { i.warehouse.flour = 10; })) ===
    '{"type":"arm_theme","themeId":"bakery"}');
ok('no resources arms wheat farm, not shop',
  act(unemploymentLine(() => {})) ===
    '{"type":"arm_theme","themeId":"wheat_farm"}');
ok('idle mill opened, not rebuilt',
  act(unemploymentLine((s, i) => {
    i.warehouse.wheat = 30;
    i.citizens = i.citizens.map((c: any) =>
      ({ ...c, cvFiled: false }));
    const mill = s.cubes.find((c: any) => c.id === 128);
    Object.assign(mill, { themeId: 'mill',
      secondThemeId: null, degraded: false, owner: 'player' });
  })) === '{"type":"focus_cube","cubeId":128}');
ok('sellable bread keeps shop fallback',
  act(unemploymentLine((_s, i) => { i.warehouse.bread = 10; })) ===
    '{"type":"arm_theme","themeId":"shop"}');
ok('absent warehouse keeps shop fallback',
  act(unemploymentLine((_s, i) => { delete i.warehouse; })) ===
    '{"type":"arm_theme","themeId":"shop"}');
ok('stopped workplace still opened first',
  act(unemploymentLine((s, i) => {
    i.warehouse.wheat = 30;
    const shop = s.cubes.find((c: any) => c.id === 129);
    Object.assign(shop, { themeId: 'shop',
      secondThemeId: null, degraded: true, owner: 'player' });
  })) === '{"type":"focus_cube","cubeId":129}');
const wheatLine = unemploymentLine((_s, i) => {
  i.warehouse.wheat = 30;
});
ok('production reason named', !!wheatLine &&
  wheatLine.textAr.includes('الطاحونة'), wheatLine?.textAr);
ok('each line under 12 words', wordsOk(wheatLine),
  wheatLine?.textAr);

const idleCube = (themeId: string) => (s: any, i: any) => {
  i.citizens = i.citizens.map((c: any) =>
    ({ ...c, cvFiled: false }));
  const cube = s.cubes.find((c: any) => c.id === 128);
  Object.assign(cube, { themeId, secondThemeId: null,
    degraded: false, owner: 'player' });
};
ok('idle farm mismatch still arms wheat farm',
  act(unemploymentLine(idleCube('farm'))) ===
    '{"type":"arm_theme","themeId":"wheat_farm"}');
ok('idle wheat farm opened, not rebuilt',
  act(unemploymentLine(idleCube('wheat_farm'))) ===
    '{"type":"focus_cube","cubeId":128}');
ok('stuck wheat outranks sellable bread',
  act(unemploymentLine((_s, i) => {
    i.warehouse.wheat = 30; i.warehouse.bread = 5;
  })) === '{"type":"arm_theme","themeId":"mill"}');
ok('stuck flour outranks sellable bread',
  act(unemploymentLine((_s, i) => {
    i.warehouse.flour = 10; i.warehouse.bread = 5;
  })) === '{"type":"arm_theme","themeId":"bakery"}');
ok('idle bakery mismatch still arms mill',
  act(unemploymentLine((s, i) => {
    i.warehouse.wheat = 30; idleCube('bakery')(s, i);
  })) === '{"type":"arm_theme","themeId":"mill"}');
const band = (mutate: (s: any, i: any) => void) =>
  unemploymentLine((s, i) => {
    i.citizens = i.citizens.map((c: any, n: number) =>
      n < 6 ? c : { ...c, wealth: 500, wealthClass: 'rich' });
    mutate(s, i);
  });
const bandWheat = band((_s, i) => { i.warehouse.wheat = 30; });
ok('34-49 band wheat arms mill with reason',
  act(bandWheat) === '{"type":"arm_theme","themeId":"mill"}' &&
  !!bandWheat?.textAr.includes('بلا عمل') &&
  !!bandWheat?.textAr.includes('الطاحونة'), bandWheat?.textAr);
const bandSellable = band((_s, i) => { i.warehouse.bread = 10; });
ok('34-49 band sellable keeps original shop line',
  act(bandSellable) === '{"type":"arm_theme","themeId":"shop"}' &&
  !!bandSellable?.textAr.includes('محل جديد يفتح مكان عمل'),
  bandSellable?.textAr);
for (const [name, line] of [
  ['flour', unemploymentLine((_s, i) => { i.warehouse.flour = 10; })],
  ['no resources', unemploymentLine(() => {})],
  ['idle', unemploymentLine(idleCube('wheat_farm'))],
  ['band wheat', bandWheat], ['band sellable', bandSellable],
] as const)
  ok(`${name} lines under 12 words`, wordsOk(line), line?.textAr);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
