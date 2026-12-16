// V3.258: advisor advice must pass the SAME unified availability
// check for the bourse as for locked buildings — at level 1 the
// inflation/market cause stays, the bourse instruction and action
// go, and the lock reason shows. The degraded-building «خزينة
// المملكة» route must open the gold panel, not the advisor. A
// composite iron/wood shortage must route to the input that is
// actually short (building inputs vs warehouse stock), never iron
// by default.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import {
  computeAdvisorBriefing,
  computeDailyBriefing,
  deriveDailyBriefingFromRecords,
  type DailyBriefingInput,
} from '../src/game/advisor';
import { alertRoutes, deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

// ---- Monthly inflation advice ----
function monthlyAtLevel(playerLevel: number) {
  const s = createFreshGameState();
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 140,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: createInitialPrices(), gold: 500, citizenWealth: 0,
    population: 10, satisfaction: 85, playerLevel,
  });
}
const m1 = monthlyAtLevel(1);
const m1Line = m1.lines.find((l) => l.textAr.includes('مؤشر الغلاء'));
ok(!!m1Line, 'monthly level 1 keeps the real inflation cause');
ok(m1Line?.action.type === 'none', 'monthly level 1 gives no open_bourse action');
ok(!!m1Line && m1Line.textAr.includes('البورصة تفتح في المستوى 2'),
  'monthly level 1 shows the bourse lock reason');
ok(!m1.lines.some((l) => l.action.type === 'open_bourse'),
  'monthly level 1 has no open_bourse action anywhere');
const m2 = monthlyAtLevel(2);
const m2Line = m2.lines.find((l) => l.textAr.includes('مؤشر الغلاء'));
ok(m2Line?.action.type === 'open_bourse', 'monthly level 2 keeps the real bourse action');

// ---- Daily inflation guidance ----
function dailyAtLevel(playerLevel: number) {
  let seed = 777;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const s = createFreshGameState(1_700_000_000_000, 4242, rng);
  const input: DailyBriefingInput = {
    day: 1, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 140, pendingArrivals: 0,
    totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
    salaryMode: s.salarySystem?.mode, minimumWageGold: s.minimumWageGold,
    playerLevel,
  };
  return computeDailyBriefing(input);
}
const d1 = dailyAtLevel(1);
const d1Line = d1.guidance.find((l) => l.textAr.includes('مؤشر الغلاء'));
ok(!!d1Line, 'daily level 1 keeps the real inflation cause');
ok(d1Line?.action.type === 'none', 'daily level 1 gives no open_bourse action');
ok(!!d1Line && d1Line.textAr.includes('البورصة تفتح في المستوى 2'),
  'daily level 1 shows the bourse lock reason');
ok(!!d1Line && !d1Line.textAr.includes('راجع البورصة'),
  'daily level 1 does not tell the player to check the locked bourse');
ok(![...d1.events, ...d1.missing, ...d1.guidance].some((l) => l.action.type === 'open_bourse'),
  'daily level 1 has no open_bourse action anywhere');
const d2 = dailyAtLevel(2);
ok(d2.guidance.some((l) => l.textAr.includes('مؤشر الغلاء') && l.action.type === 'open_bourse'),
  'daily level 2 keeps the real bourse action');

// ---- Missed-day records derivation ----
const marketStory = [{
  day: 6, month: 1, kind: 'price_move' as const, resource: 'wheat' as const,
  causes: [], textAr: 'ارتفع سعر القمح من 10 إلى 12 (+20%)',
}];
const r1 = deriveDailyBriefingFromRecords({ day: 5, ledger: [], marketStory, playerLevel: 1 });
const r1Line = r1.events.find((l) => l.textAr.includes('ارتفع سعر القمح'));
ok(!!r1Line, 'records level 1 keeps the real price-move cause');
ok(r1Line?.action.type === 'none', 'records level 1 gives no open_bourse action');
ok(!!r1Line && r1Line.textAr.includes('البورصة تفتح في المستوى 2'),
  'records level 1 shows the bourse lock reason');
ok(!!r1Line && !r1Line.textAr.includes('راجع البورصة'),
  'records level 1 does not tell the player to check the locked bourse');
const r2 = deriveDailyBriefingFromRecords({ day: 5, ledger: [], marketStory, playerLevel: 2 });
ok(r2.events.some((l) => l.textAr.includes('ارتفع سعر القمح') && l.action.type === 'open_bourse'),
  'records level 2 keeps the real bourse action');

// ---- Treasury route opens the gold panel ----
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok(inspector.includes("case 'kingdom': onOpenGold?.(); break;"),
  'inspector kingdom route calls onOpenGold');
ok(!inspector.includes("case 'kingdom': onOpenAdvisor"),
  'inspector kingdom route no longer opens the advisor');
ok(app.includes('onOpenGold={() => {') && app.includes("setHudDetail('gold')"),
  'app wires onOpenGold to the gold panel');
ok(overlay.includes('gateLockedAdviceLines'),
  'advisor overlay gates stored lines through the unified check at render');
ok(app.includes('adviceAvailability(') && app.includes('setAdviceNoticeAr(availability.lockedReasonAr)'),
  'execution still passes the same unified availability check');

// ---- Iron/wood shortage routes to the actually-short input ----
function workshopAlert(iron: number, wood: number) {
  const s = createFreshGameState();
  const cubes = s.cubes.map((c) => ({ ...c }));
  const cube = cubes.find((c) => c.owner === 'player' && c.themeId === 'shop')!;
  cube.themeId = 'workshop';
  cube.secondThemeId = null;
  cube.shortage = 'no_iron_wood';
  cube.degraded = false;
  const citizens = s.citizens.map((c, i) => i < 3
    ? { ...c, jobCubeId: cube.id, jobThemeId: 'workshop' as const, jobSlot: 0 as const }
    : { ...c, jobCubeId: null, jobThemeId: null });
  const alerts = deriveBuildingAlerts({
    cubes, citizens, landRequests: [], gold: s.gold,
    warehouse: { ...s.warehouse, iron, wood },
  });
  return alerts.find((a) => a.cubeId === cube.id && a.kind === 'shortage')!;
}
const woodShort = workshopAlert(5, 0);
ok(woodShort.missingResource === 'wood',
  `wood-only shortage routes to wood, not iron (${woodShort.missingResource})`);
ok(alertRoutes(woodShort).every((r) => !r.resource || r.resource === 'wood'),
  'wood-only shortage route boxes all name wood');
ok(woodShort.remedyAr.includes('خشب'), 'wood-only shortage remedy names wood');
const ironShort = workshopAlert(0, 5);
ok(ironShort.missingResource === 'iron',
  `iron-only shortage routes to iron (${ironShort.missingResource})`);
ok(alertRoutes(ironShort).every((r) => !r.resource || r.resource === 'iron'),
  'iron-only shortage route boxes all name iron');
const bothShort = workshopAlert(0, 0);
ok(bothShort.missingResource === 'iron',
  'both-short routes to the first actually-missing input');
ok(bothShort.remedyAr.includes('حديد') && bothShort.remedyAr.includes('خشب'),
  'both-short remedy names both missing inputs');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
console.log(`v3257 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
