// V3.866 — investment alert cards joined facts into visual lines
// past احمد's under-12 law (2026-12-17: details in full must not
// reach 12 words). The land_request card put applicant + building
// + the whole reason on one line (Instinct live: «سامي المغربي
// يريد بناء محل تجاري هنا — 29 مواطنًا يعيشون ويشترون بلا محل
// وسيط في المملكة» = 16 words); the project_waiting card joined
// import + owner funds + shortfall + failed retries into one
// ~13-word line. Each fact is now its own short visual line;
// Inspector preserves line breaks (whitespace-pre-line). No
// amounts, reasons or alert logic changed.
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const allShort = (s: string) => s.split('\n').every((l) => words(l) < 12);
const show = (s: string) =>
  s.split('\n').map((l) => `${words(l)}:${l}`).join(' | ');

const state = createFreshGameState(Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
const cube = state.cubes.find((c) => c.owner === 'player')!;
cube.themeId = null;
cube.secondThemeId = null;
cube.degraded = false;
cube.shortage = null;
cube.secondShortage = null;
cube.privateOwnerId = 42;
cube.privateIntendedTheme = 'gem_mine';
cube.privateBuildRetries = 2;

const citizen = state.citizens[0];
citizen.id = 42;
citizen.name = 'سامي المغربي';
citizen.wealth = 1;
citizen.wageSilver = 0;

const req: any = {
  id: 'r1', citizenId: 42, cubeId: cube.id, price: 14, month: 1,
  businessThemeId: 'shop', signal: 'work', source: 'no_shop',
  reasonAr: '29 مواطنًا يعيشون ويشترون بلا محل وسيط في المملكة\n— المملكة تحتاج محلًا',
  selfContribution: 72, totalCost: 103, crewNeeded: 2,
  grantAsk: 31, reserveGold: 28, projectCost: 61, planTotal: 103,
};

const alerts = deriveBuildingAlerts({
  cubes: [cube], citizens: state.citizens, landRequests: [req],
  gold: state.gold, prices: state.prices,
  population: state.population, totalMonths: 24,
  warehouse: state.warehouse,
});

const land = alerts.find((a) => a.kind === 'land_request')!;
check(!!land, 'land_request alert exists');
check(allShort(land.detailAr), 'land detail every line under 12 words',
  show(land.detailAr));
check(allShort(land.remedyAr), 'land remedy every line under 12 words',
  show(land.remedyAr));
check(land.detailAr.includes('سامي المغربي') &&
  land.detailAr.includes('محل تجاري') &&
  land.detailAr.includes('29 مواطنًا يعيشون ويشترون بلا محل وسيط في المملكة') &&
  land.detailAr.includes('المملكة تحتاج محلًا') &&
  land.detailAr.includes('الأرض 14') &&
  land.detailAr.includes('المشروع 61') &&
  land.detailAr.includes('احتياطي 28') &&
  land.detailAr.includes('يمتلك 72') &&
  land.detailAr.includes('يطلب منحة 31 ذهب بالضبط'),
  'land facts kept', land.detailAr);

const waiting = alerts.find((a) => a.kind === 'project_waiting')!;
check(!!waiting, 'project_waiting alert exists');
check(allShort(waiting.detailAr), 'waiting detail every line under 12 words',
  show(waiting.detailAr));
check(allShort(waiting.remedyAr), 'waiting remedy every line under 12 words',
  show(waiting.remedyAr));
check(waiting.detailAr.includes('سامي المغربي') &&
  waiting.detailAr.includes('منجم أحجار كريمة') &&
  waiting.detailAr.includes('فاتورته دلوقتي') &&
  waiting.detailAr.includes('ومعاه 1 ذهب') &&
  waiting.detailAr.includes('ينقصه') &&
  waiting.detailAr.includes('محاولات البناء الفاشلة المسجلة 2 مرتان'),
  'waiting facts kept', waiting.detailAr);

check(GAME_VERSION === 'V3.866', 'version is V3.866', GAME_VERSION);
console.log(`\n==== V3.866 INVESTMENT ALERT SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
