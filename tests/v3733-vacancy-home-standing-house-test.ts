// V3.733: the vacant-home conversation topic compared standing
// house capacity against EVERY sheltered citizen — hotel tenants
// and degraded-house residents filled the count, so a real empty
// standing house was never talked about. Vacancy is per standing
// house cube: its own residents against its own units.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES, HOUSE_CAPACITY } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.733', parseFloat(GAME_VERSION.slice(1)) >= 3.733, GAME_VERSION);

const TM = 200;
function topic(mode: 'hotel-full' | 'degraded-full' | 'standing-full' | 'standing-empty'): string {
  const state = createFreshGameState(41);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const place = (t: ThemeId, row: number, col: number, degraded = false) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1; c.degraded = degraded;
    return c;
  };
  const farm = place('farm', 8, 9);
  const house = place('house', 9, 9); // standing, empty unless standing-full
  const hotel = mode === 'hotel-full' ? place('hotel', 9, 10) : null;
  const degradedHouse = mode === 'degraded-full' ? place('house', 9, 11, true) : null;
  const template = state.citizens[0];
  const mk = (over: Partial<Citizen>): Citizen => ({
    ...template, spouseId: null, parentIds: null,
    jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'farm', employerId: null,
    homeCubeId: null, hotelCubeId: null, wealth: 0, opinionOfKing: 0,
    memories: [], illness: null, skills: undefined, affinities: undefined,
    conversationLog: undefined, preferredVenueCubeId: null,
    birthMonth: TM - 30, ...over,
  });
  const pair = [mk({ id: 1, householdId: 901 }), mk({ id: 2, householdId: 902 })];
  const fillers: Citizen[] = [];
  for (let i = 0; i < HOUSE_CAPACITY; i++) {
    const over: Partial<Citizen> =
      mode === 'hotel-full' ? { hotelCubeId: hotel!.id, ...(i < 3 ? { jobCubeId: hotel!.id, jobThemeId: 'hotel' as ThemeId } : {}) }
      : mode === 'degraded-full' ? { homeCubeId: degradedHouse!.id }
      : mode === 'standing-full' ? { homeCubeId: house.id }
      : {};
    fillers.push(mk({ id: 10 + i, householdId: 910 + i, ...over }));
  }
  const res = generateMonthlyConversations({
    citizens: [...pair, ...fillers], cubes: state.cubes,
    warehouse: state.warehouse, prices: { ...BASE_BUY_PRICES },
    totalMonths: TM, rng: createSeededRng(7),
  });
  return res.conversations[0]?.topic ?? 'none';
}

ok('empty standing house talked about despite full hotel',
  topic('hotel-full') === 'vacancy_home', topic('hotel-full'));
ok('empty standing house talked about despite degraded residents',
  topic('degraded-full') === 'vacancy_home', topic('degraded-full'));
ok('control: full standing house is no vacancy topic',
  topic('standing-full') !== 'vacancy_home', topic('standing-full'));
ok('control: empty standing house is the topic',
  topic('standing-empty') === 'vacancy_home', topic('standing-empty'));

const src = readFileSync(new URL('../src/game/conversations.ts', import.meta.url), 'utf8');
ok('vacancy reads per-cube standing residents',
  src.includes('hasVacantStandingHouse(ctx.citizens, ctx.cubes)'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3733 vacancy home standing house OK');
