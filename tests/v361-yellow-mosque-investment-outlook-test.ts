// V3.61 — owner V3.60 photo: yellow "!" on the mosque must SAY, inside,
// exactly what is wanted from real logic (never silent, never generic);
// the advisor investment section is ALWAYS present (requests with the
// land/project/grant/reserve breakdown + accept/reject, or no requests
// with the nearest candidate and his real progress); and the grant
// generation gate is reachable by an ordinary citizen (balanced, no
// theme skill) who really worked and saved his self-contribution.
// Run: bun tests/v361-yellow-mosque-investment-outlook-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { deriveBuildingAlerts, alertForCube } from '../src/game/buildingAlerts';
import {
  deriveInvestmentOutlook,
  runMonthlyLandRequests,
} from '../src/game/privateLand';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh: any = createFreshGameState(3);
const TM = 60;

// ── 1. Mosque badge = exact wanted amount inside ─────────────────────
{
  const mosque = { ...fresh.cubes.find((c: any) => c.themeId === 'mosque'), degraded: true };
  const alerts = deriveBuildingAlerts({
    cubes: [mosque], citizens: [], landRequests: [],
    gold: 0, population: 12, totalMonths: 12,
  } as any);
  const a = alertForCube(alerts, mosque.id);
  check('degraded mosque alert exists', !!a && a.kind === 'degraded', JSON.stringify(alerts));
  check('mosque card names mosque + unpaid upkeep', !!a && a.detailAr.includes('مسجد') && a.detailAr.includes('صيانة'), a?.detailAr);
  // Real upkeep: 1 built slot x 0.5 gold at full ramp (classes.ts).
  check('mosque card states exact upkeep 0.5 + treasury 0', !!a && a.detailAr.includes('0.5') && /الخزينة 0/.test(a.detailAr), a?.detailAr);
  check('mosque remedy states exact amount wanted', !!a && a.remedyAr.includes('0.5'), a?.remedyAr);
  const healthy = deriveBuildingAlerts({
    cubes: [{ ...mosque, degraded: false }], citizens: [], landRequests: [],
    gold: 0, population: 12, totalMonths: 12,
  } as any);
  check('healthy mosque (0 workers by design): no badge, no card', !alertForCube(healthy, mosque.id), JSON.stringify(healthy));
}
// Partial crew: badge in 3D (not full crew) must not be silent inside.
{
  const cube = { ...fresh.cubes[0], id: 10, row: 5, col: 5, owner: 'player', themeId: 'wheat_farm', secondThemeId: null, degraded: false, shortage: null, secondShortage: null, privateOwnerId: null, privateIntendedTheme: null };
  const one = { ...fresh.citizens[0], id: 1, jobCubeId: 10, jobThemeId: 'wheat_farm' };
  const a = alertForCube(deriveBuildingAlerts({ cubes: [cube], citizens: [one], landRequests: [] } as any), 10);
  check('partial crew 1/2 alert exists (badge not silent)', !!a && a.kind === 'unstaffed', JSON.stringify(a));
  check('partial crew card exact: needs 2, has 1, missing 1', !!a && /2/.test(a.detailAr) && /1/.test(a.detailAr) && a.detailAr.includes('ينقص'), a?.detailAr);
}
// Engine badge and Inspector card share ONE derivation (no divergence).
{
  const eng = read('src/world3d/WorldEngine.ts');
  check('engine badge driven by deriveBuildingAlerts', /alertSlotKeys|deriveBuildingAlerts\(\{[^}]*payload/.test(eng));
  check('engine no longer invents its own badge condition', !eng.includes('const showBadge = unstaffed ||'));
}

// ── 2. Advisor section always + nearest candidate progress ───────────
const mkCitizen = (over: any = {}) => ({
  ...fresh.citizens[0], id: 777, name: 'مواطن عادي', wealth: 10, wageSilver: 0,
  birthMonth: TM - 30, spouseId: null, jobCubeId: null, jobThemeId: null,
  employerId: null, homeCubeId: null, memories: [], skills: {},
  traits: { ...fresh.citizens[0].traits, ambition: 'balanced' }, ...over,
});
{
  const saver = mkCitizen({ wealth: 20, skills: { shop: 6 } });
  const poorer = mkCitizen({ id: 778, name: 'أفقر', wealth: 2 });
  const outlook: any = deriveInvestmentOutlook({
    cubes: fresh.cubes, citizens: [poorer, saver], landRequests: [],
    totalMonths: TM, prices: fresh.prices,
  });
  check('outlook: no requests stated honestly', outlook && outlook.requestCount === 0, JSON.stringify(outlook));
  check('outlook: nearest candidate is the saver', outlook?.nearest?.citizenId === 777, JSON.stringify(outlook?.nearest));
  const n = outlook?.nearest;
  check('outlook: progress is real arithmetic', !!n && n.gateGold > 0 && n.remainingGold === Math.max(0, Math.ceil(n.gateGold - n.wealth)) && n.progressPct === Math.min(100, Math.floor((n.wealth / n.gateGold) * 100)), JSON.stringify(n));
  check('outlook: plan breakdown land+project+workingCapital+reserve=total, grant=deficit', !!n && n.landPrice + n.projectCost + n.workingCapitalGold + n.reserveGold === n.planTotal && n.grantAsk === Math.max(0, n.planTotal - n.wealth), JSON.stringify(n));
  check('outlook: blocker named in Arabic', !!n && typeof n.blockerAr === 'string' && n.blockerAr.length > 5, n?.blockerAr);
  const adv = read('src/components/AdvisorOverlay.tsx');
  check('advisor section always rendered (not gated on requests>0)', adv.includes('طلبات استثمار المواطنين') && !adv.includes('{state.landRequests.length > 0 && ('));
  check('advisor empty state shows nearest candidate + progress', adv.includes('deriveInvestmentOutlook') && adv.includes('أقرب مرشح'));
}

// ── 3. Ordinary citizen reaches real grant generation ────────────────
{
  const state: any = createFreshGameState(3);
  state.totalMonths = TM; state.population = 30;
  for (const k of Object.keys(state.warehouse)) state.warehouse[k] = 0;
  // Ordinary: balanced ambition, no wheat_farm skill, but 6 real months
  // worked (shop practice) and saved past the 50% self-contribution gate
  // for the cheapest food-signal project (wheat_farm, gate ~25 gold).
  const ordinary = mkCitizen({ wealth: 40, skills: { shop: 6 } });
  const res: any = runMonthlyLandRequests({
    cubes: state.cubes, citizens: [ordinary], landRequests: [],
    totalMonths: TM, population: 30, prices: state.prices,
    chains: state.chains, warehouse: state.warehouse,
    lastMonthStats: { ...createZeroLastMonthStats(), unmetFood: 3 },
    staffedSlots: new Set<string>(),
  } as any);
  check('ordinary saver+worker generates a real request', res.generated.length === 1, JSON.stringify(res.generated));
  const req = res.generated[0];
  check('generated request is a grant ask (deficit > 0)', !!req && req.grantAsk > 0 && req.grantAsk === req.planTotal - req.selfContribution, JSON.stringify(req));
  // Control: same citizen with NO work practice and no ambition/skill
  // still cannot — the gate is earned, not free.
  const idle = mkCitizen({ id: 779, wealth: 40, skills: {} });
  const res2: any = runMonthlyLandRequests({
    cubes: state.cubes, citizens: [idle], landRequests: [],
    totalMonths: TM, population: 30, prices: state.prices,
    chains: state.chains, warehouse: state.warehouse,
    lastMonthStats: { ...createZeroLastMonthStats(), unmetFood: 3 },
    staffedSlots: new Set<string>(),
  } as any);
  check('idle ordinary (no practice) still gated out', res2.generated.length === 0, JSON.stringify(res2.generated));
}
check('version is V3.61 or later', /V3\.(6[1-9]|[7-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
