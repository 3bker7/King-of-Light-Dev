// V3.1689 — Arabic counted-noun form: 3-10 takes the plural
// («5 مواطنين», «5 مرات»), not the 11-99 accusative singular
// («5 مواطنًا», «5 مرة») that materialChains / dailyBond /
// marriageOffice / mosqueView printed for every count. 1, 2 and
// 11+ keep their correct forms. Display only, no numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { deriveDailyBond } from '../src/game/dailyBond';
import { marriageFormationView } from '../src/game/marriageOffice';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1689, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31689-counted-noun-plural-test.ts'"));

// No counted «مواطنًا»/«مرة» template left in the four files.
for (const f of ['materialChains', 'dailyBond', 'marriageOffice', 'mosqueView']) {
  const src = readFileSync(`src/game/${f}.ts`, 'utf8');
  ok(`${f} no fixed counted form`,
    !/\}\s*(مواطنًا|مرة)(?![\p{L}])/u.test(src), f);
}

// Material chains + daily bond: 5 citizens, 7 times -> plural.
const base = createFreshGameState(21);
const state5 = {
  ...base,
  lastMonthStats: {
    ...base.lastMonthStats,
    unmetFood: 5, toolRepairsServed: 7,
    toolRepairsUnmet: 3, toolConsumablesUnmet: 4,
  },
} as never;
const pulse5 = deriveMaterialChainPulse(state5);
const byId5 = Object.fromEntries(pulse5.chains.map((c) => [c.id, c]));
ok('fish unmet 5 plural', byId5.fish.unmetAr.includes('5 مواطنين'), byId5.fish.unmetAr);
ok('tools served 7 plural', byId5.tools.salesAr.includes('خُدم 7 مرات'), byId5.tools.salesAr);
ok('tools unmet 7 plural', byId5.tools.unmetAr.includes('7 مرات'), byId5.tools.unmetAr);
const emergent5 = deriveDailyBond(state5).emergentAr.join('\n');
ok('daily bond 5 plural', emergent5.includes('5 مواطنين'), emergent5);

// 11+ keeps accusative singular; 1 and 2 keep their forms.
const state11 = {
  ...base,
  lastMonthStats: {
    ...base.lastMonthStats,
    unmetFood: 11, toolRepairsServed: 11,
    toolRepairsUnmet: 1, toolConsumablesUnmet: 1,
  },
} as never;
const byId11 = Object.fromEntries(
  deriveMaterialChainPulse(state11).chains.map((c) => [c.id, c]));
ok('fish unmet 11 accusative', byId11.fish.unmetAr.includes('11 مواطنًا'), byId11.fish.unmetAr);
ok('tools served 11 singular', byId11.tools.salesAr.includes('خُدم 11 مرة'), byId11.tools.salesAr);
ok('tools unmet 2 dual', byId11.tools.unmetAr.includes('مرتين'), byId11.tools.unmetAr);
const state1 = {
  ...base,
  lastMonthStats: { ...base.lastMonthStats, unmetFood: 1 },
} as never;
ok('daily bond 1 singular',
  deriveDailyBond(state1).emergentAr.join('\n').includes('1 مواطن —'),
  deriveDailyBond(state1).emergentAr.join(' | '));

// Marriage office: five same-gender singles -> plural everywhere.
const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const TM = 100;
const template = fresh.citizens[0];
const citizen = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null, homeCubeId: null,
  householdId: 9000 + (over.id ?? 0), wealth: 0, memories: [],
  housingRequestMonth: TM, marriedMonth: null, birthMonth: TM - 30,
  cvFiled: true, cvFiledMonth: TM, ...over,
});
const five = marriageFormationView(
  [0, 1, 2, 3, 4].map((i) => citizen({ id: 400 + i, gender: 'm' })), TM);
const fiveText = five.linesAr.join('\n');
ok('marriage total 5 plural', fiveText.includes('5 عزاب بالغين'), fiveText);
ok('marriage without partner 5 plural',
  fiveText.includes('بلا شريك ممكن 5 مواطنين'), fiveText);
ok('marriage reason 5 plural',
  fiveText.includes('5 مواطنين مفيش أعزب'), fiveText);
const pair = marriageFormationView(
  [citizen({ id: 100, gender: 'm' }), citizen({ id: 101, gender: 'f' })], TM);
ok('marriage pair 2 dual',
  pair.linesAr.join('\n').includes('2 أعزبان بالغان'),
  pair.linesAr.join(' | '));

// Mosque: 5 selected, 3 completed, 6 buffed, 4 last attendance.
const T0 = 1_700_000_000_000;
const freshM = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = freshM.cubes.find((c) => c.themeId === 'mosque')!;
const ids = freshM.citizens.slice(0, 6).map((c) => c.id);
const active: GameState = {
  ...freshM,
  activePrayer: {
    id: 99, day: freshM.day, key: 'dhuhr', nameAr: 'الظهر',
    triggerAbsMinute: 720, deadlineAbsMinute: 725,
    attendees: ids.slice(0, 5).map((citizenId) => ({ citizenId, mosqueCubeId: mosque.id, mosqueSlot: 0 as const })),
    completedCitizenIds: ids.slice(0, 3), logged: false,
  },
  prayerLog: [{ day: 3, key: 'asr', attendance: 4 }],
  citizens: freshM.citizens.map((c) =>
    ids.includes(c.id) ? { ...c, prayerBuffUntil: 10_000 } : c),
};
const view = mosquePrayerSatisfactionExistenceView(active, mosque.id, 0);
const text = view.linesAr.join('\n');
ok('mosque session plural',
  text.includes('اتختار 5 مواطنين · كمل 3 مواطنين.'), text);
ok('mosque here plural',
  text.includes('للمسجد ده: 5 مواطنين · كمل 3 مواطنين.'), text);
ok('mosque buffed 6 plural',
  text.includes('عندهم النشاط دلوقتي 6 مواطنين.'), text);
ok('mosque attendance 4 plural', text.includes('كملها 4 مواطنين.'), text);

const allLines = [
  ...pulse5.chains.flatMap((c) => [c.salesAr, c.unmetAr]),
  ...deriveDailyBond(state5).emergentAr,
  ...five.linesAr, ...view.linesAr,
];
ok('every line under 12 words',
  allLines.every((l) => l.split('\n').every((s) => words(s) < 12)),
  allLines.filter((l) => words(l) >= 12).join(' | '));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
