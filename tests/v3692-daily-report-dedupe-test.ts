// V3.692: Instinct V3.687 — daily report repeated the same idle
// workplace warning verbatim per building (bakery no-flour x3,
// weaving x2), crowding distinct causes out of the 3-line cap.
// Identical warnings now group into one line with a named repeat
// count (V3.1893; originally a bare xN multiplier), the
// overflow counts hidden PLACES, and stored briefings dedupe on
// hydrate so old saves stop showing repeats too.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  computeDailyBriefing,
  sanitizeDailyBriefingsOnHydrate,
} from '../src/game/advisor';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.692', Number(GAME_VERSION.split('.')[1]) >= 692, GAME_VERSION);

const s: any = createFreshGameState(Date.UTC(2026, 11, 17, 12), 11, createSeededRng(11));
const owned = s.cubes.filter((c: any) => c.owner === 'player' && !c.isRocky).slice(0, 6);
const themes = ['bakery', 'bakery', 'bakery', 'weaver', 'weaver', 'bakery'];
const cubes = s.cubes.map((c: any) => {
  const i = owned.findIndex((o: any) => o.id === c.id);
  return i >= 0 ? { ...c, themeId: themes[i], secondThemeId: null, degraded: false } : c;
});
const input = (cs: any) => ({
  day: 5, snapshot: null, cubes: cs, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: s.gold,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: s.totalMonths, chains: s.chains,
  peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
  lastMonthStats: s.lastMonthStats,
} as any);

const b = computeDailyBriefing(input(cubes));
const texts = b.missing.map((l) => l.textAr);
ok('no verbatim duplicate missing lines',
  new Set(texts).size === texts.length, JSON.stringify(texts));
ok('grouped line carries named repeat count',
  texts.some((t) => /\nتكرر \d+ (?:مرتان|مرات|مرة)\.$/.test(t)),
  JSON.stringify(texts));
ok('no bare repeat multiplier',
  texts.every((t) => !/×\d+/.test(t)), JSON.stringify(texts));

// Stored briefing with repeats dedupes on hydrate, count preserved.
const line = { severity: 'high', textAr: 'المخبز واقف: لا دقيق.', action: { type: 'none' } };
const stored = sanitizeDailyBriefingsOnHydrate([
  { day: 4, read: false, events: [], missing: [line, line, line], guidance: [] },
] as any);
ok('stored repeats collapse to one line', stored[0].missing.length === 1,
  JSON.stringify(stored[0].missing));
ok('stored collapse keeps named 3-repeat count',
  stored[0].missing[0].textAr.endsWith('\nتكرر 3 مرات.'),
  stored[0].missing[0].textAr);

// Control: a lone stored line passes through untouched.
const lone = sanitizeDailyBriefingsOnHydrate([
  { day: 4, read: false, events: [], missing: [line], guidance: [] },
] as any);
ok('lone line unchanged',
  lone[0].missing.length === 1 && lone[0].missing[0].textAr === line.textAr,
  JSON.stringify(lone[0].missing));

console.log(fails === 0 ? 'ALL PASS v3692' : `${fails} FAIL v3692`);
process.exit(fails === 0 ? 0 : 1);
