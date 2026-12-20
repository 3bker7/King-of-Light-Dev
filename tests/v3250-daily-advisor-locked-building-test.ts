// V3.250: the DAILY advisor text must pass the same unified
// availability check as the monthly briefing. A stopped weaver's
// real blocker names a fiber farm locked until level 2; at level 1
// the daily report keeps the cause, drops the build instruction and
// action, and names the lock. At level 2 the real remedy stays.
import { createFreshGameState } from '../src/game/gameState';
import { computeDailyBriefing, type DailyBriefingInput } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };

function dailyAtLevel(playerLevel: number) {
  let seed = 777;
  const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const s = createFreshGameState(1_700_000_000_000, 4242, rng);
  const cubes = s.cubes.map((c) => ({ ...c }));
  const weaver = cubes.find(
    (c) => c.owner === 'player' && c.themeId === 'shop'
  )!;
  weaver.themeId = 'weaver';
  // Isolate the weaver: founding workplaces would fill the daily
  // idle cap (3) before its line can appear.
  for (const c of cubes) {
    if (c.owner === 'player' && c.id !== weaver.id &&
        c.themeId !== 'house' && c.themeId !== 'palace' && c.themeId !== 'mosque') {
      c.themeId = null;
      c.secondThemeId = null;
    }
  }
  const input: DailyBriefingInput = {
    day: 1,
    snapshot: null,
    cubes,
    citizens: s.citizens,
    warehouse: s.warehouse,
    prices: s.prices,
    gold: s.gold,
    population: s.population,
    satisfaction: s.satisfaction,
    hungerFlag: false,
    taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth,
    ledger: [],
    marketStory: [],
    births: 0,
    arrivals: 0,
    emigrated: 0,
    villagesJoined: [],
    wagePaidGold: 0,
    wageDueGold: 0,
    wageWorkers: 0,
    monthPayrollPaid: 0,
    monthPayrollWorkers: 0,
    arrears: 0,
    bankLoans: [],
    inflationIndex: 100,
    pendingArrivals: 0,
    totalMonths: 1,
    chains: s.chains,
    peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold,
    lastMonthStats: s.lastMonthStats,
    salaryMode: s.salarySystem?.mode,
    minimumWageGold: s.minimumWageGold,
    playerLevel,
  };
  return computeDailyBriefing(input);
}

const level1 = dailyAtLevel(1);
const locked = level1.missing.find((l) => l.textAr.includes('ورشة النسيج'));
ok(!!locked, 'level 1 daily report still names the real weaver cause');
ok(!!locked && locked.textAr.includes('لا يوجد قطن ولا كتان'),
  'level 1 daily report keeps the recorded shortage cause');
ok(locked?.action.type === 'none',
  'level 1 daily report gives no build action for the locked fiber farm');
ok(!!locked && locked.textAr.includes('تفتح في المستوى 2'),
  'level 1 daily report explains the lock level');
ok(!!locked && locked.textAr.includes('الحل ينتظر فتح المستوى 2'),
  'level 1 daily report says the solution waits, no invented alternative');
ok(!!locked && !locked.textAr.includes('ازرع'),
  'level 1 daily report does not tell the player to plant the locked farm now');
ok(![...level1.missing, ...level1.guidance].some(
  (l) => l.action.type === 'arm_theme' &&
    ((l.action as { themeId?: string }).themeId === 'cotton_farm' ||
     (l.action as { themeId?: string }).themeId === 'flax_farm')),
  'level 1 daily missing/guidance carry no locked fiber-farm action');
ok(!level1.guidance.some((l) => l.textAr.includes('القطن') || l.textAr.includes('الكتان')),
  'level 1 daily guidance does not repeat the locked remedy as top priority');

const level2 = dailyAtLevel(2);
const open = level2.missing.find((l) => l.textAr.includes('ورشة النسيج'));
ok(!!open && open.textAr.includes('ازرع القطن أو الكتان'),
  'level 2 daily report keeps the real blocker instruction verbatim');
ok(open?.action.type === 'arm_theme' &&
  ((open.action as { themeId?: string }).themeId === 'cotton_farm' ||
   (open.action as { themeId?: string }).themeId === 'flax_farm'),
  'level 2 daily report keeps the real fiber-farm build action');

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
console.log(`v3250 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
