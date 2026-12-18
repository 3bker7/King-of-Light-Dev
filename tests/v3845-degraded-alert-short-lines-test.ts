// V3.845 — degraded-upkeep alert card joined treasury/palace/total
// facts into one ~19-word visual line (and two long building names
// into the header line), past احمد's under-12 law (2026-12-17).
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveBuildingAlerts } from '../src/game/buildingAlerts';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const allShort = (s: string) => s.split('\n').every((l) => words(l) < 12);

const state = createFreshGameState(Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
const cube = state.cubes.find((c) => c.owner === 'player')!;
cube.themeId = 'gem_mine';
cube.secondThemeId = 'sheep_pasture';
cube.degraded = true;
cube.shortage = null;
cube.secondShortage = null;

// Crown payer: treasury + palace + kingdom total facts.
cube.privateOwnerId = null;
const crown = deriveBuildingAlerts({
  cubes: [cube], citizens: state.citizens, landRequests: [],
  gold: 1, treasurySilver: 50, palaceGold: 2, palaceSilver: 25,
  prices: state.prices, population: state.population,
  totalMonths: 24, warehouse: state.warehouse,
}).find((a) => a.kind === 'degraded')!;
check(!!crown, 'crown degraded alert exists');
check(allShort(crown.detailAr), 'crown detail every line under 12 words',
  crown.detailAr.split('\n').map((l) => `${words(l)}:${l}`).join(' | '));
check(allShort(crown.remedyAr), 'crown remedy every line under 12 words',
  crown.remedyAr.split('\n').map((l) => `${words(l)}:${l}`).join(' | '));
check(crown.detailAr.includes('خزينتك 1.5 ذهب') &&
  crown.detailAr.includes('قصر الشعب 2.25 ذهب') &&
  crown.detailAr.includes('صيانة المملكة كلها'),
  'crown facts kept', crown.detailAr);
check(crown.titleAr.includes('منجم أحجار كريمة') &&
  crown.titleAr.includes('مرعى أغنام الصوف'),
  'both buildings named in title', crown.titleAr);

// Private payer: owner wallet facts, never treasury.
const owner = state.citizens[0];
owner.id = 42;
owner.wealth = 0;
owner.wageSilver = 0;
cube.privateOwnerId = 42;
const priv = deriveBuildingAlerts({
  cubes: [cube], citizens: state.citizens, landRequests: [],
  gold: 999, treasurySilver: 0, palaceGold: 999, palaceSilver: 0,
  prices: state.prices, population: state.population,
  totalMonths: 24, warehouse: state.warehouse,
}).find((a) => a.kind === 'degraded')!;
check(!!priv, 'private degraded alert exists');
check(allShort(priv.detailAr), 'private detail every line under 12 words',
  priv.detailAr.split('\n').map((l) => `${words(l)}:${l}`).join(' | '));
check(allShort(priv.remedyAr), 'private remedy every line under 12 words',
  priv.remedyAr.split('\n').map((l) => `${words(l)}:${l}`).join(' | '));
check(priv.detailAr.includes('مش من خزينة المملكة'),
  'private payer honesty kept', priv.detailAr);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
