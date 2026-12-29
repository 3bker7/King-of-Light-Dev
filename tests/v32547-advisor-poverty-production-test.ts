// V3.2550 — advisor poverty line production truth (owner
// defect 2026-12-23: «نتاجر بإيه واحنا معندناش موارد»).
// The briefing poverty line armed a shop even when wheat sat
// stuck with no mill, contradicting the first step. It now
// ranks the same production opportunity before the shop
// fallback; arrears/stopped-workplace remedies keep priority.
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
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32547-advisor-poverty-production-test.ts'"));

const povertyLine = (mutate: (s: any, input: any) => void) => {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 23, 12), 4242);
  // 14 poor citizens, avg wealth 5; no production/shop cubes.
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 5, jobCubeId: null, jobSlot: null,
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
    prices: {}, gold: s.gold, citizenWealth: 70,
    population: 14, satisfaction: s.satisfaction,
    warehouse: s.warehouse,
  };
  mutate(s, input);
  const line = computeAdvisorBriefing(input).lines.find(
    (l) => l.textAr.includes('جيوب المواطنين') ||
      l.textAr.includes('مكان عمل واقف صيانة'));
  return line;
};
const act = (l: any) => JSON.stringify(l?.action);

ok('stuck wheat arms mill, not shop',
  act(povertyLine((_s, i) => { i.warehouse.wheat = 30; })) ===
    '{"type":"arm_theme","themeId":"mill"}');
ok('stuck flour arms bakery, not shop',
  act(povertyLine((_s, i) => { i.warehouse.flour = 10; })) ===
    '{"type":"arm_theme","themeId":"bakery"}');
ok('no resources arms wheat farm, not shop',
  act(povertyLine(() => {})) ===
    '{"type":"arm_theme","themeId":"wheat_farm"}');
ok('idle mill is opened, not rebuilt',
  act(povertyLine((s, i) => {
    i.warehouse.wheat = 30;
    i.citizens = i.citizens.map((c: any) =>
      ({ ...c, cvFiled: false }));
    const mill = s.cubes.find((c: any) => c.id === 128);
    Object.assign(mill, { themeId: 'mill',
      secondThemeId: null, degraded: false, owner: 'player' });
  })) === '{"type":"focus_cube","cubeId":128}');
ok('sellable bread keeps shop fallback',
  act(povertyLine((_s, i) => { i.warehouse.bread = 10; })) ===
    '{"type":"arm_theme","themeId":"shop"}');
ok('absent warehouse keeps shop fallback',
  act(povertyLine((_s, i) => { delete i.warehouse; })) ===
    '{"type":"arm_theme","themeId":"shop"}');
ok('arrears still open bank first',
  act(povertyLine((_s, i) => {
    i.warehouse.wheat = 30; i.arrears = 50;
  })) === '{"type":"open_bank"}');
ok('stopped workplace still opened first',
  act(povertyLine((s, i) => {
    i.warehouse.wheat = 30;
    const shop = s.cubes.find((c: any) => c.id === 129);
    Object.assign(shop, { themeId: 'shop',
      secondThemeId: null, degraded: true, owner: 'player' });
  })) === '{"type":"focus_cube","cubeId":129}');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
