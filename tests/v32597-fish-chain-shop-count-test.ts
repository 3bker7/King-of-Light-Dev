// V3.2597 — fish chain pulse counted the generic shop
// (broker for every good) as a fish-chain building:
// CHAIN_THEMES.fish was ['sea', 'shop'], so two shops and
// no sea printed «سلسلة السمك: 2 مبنيان» with shop seats
// as chain seats and a shop blocker as the fish blocker,
// while nothing could catch fish. The dedicated clothing
// shop stays in clothes/leather; the generic shop belongs
// to no single chain. Fish buildings/seats/blocker now
// come from the sea only; stock/sales/unmet lines stay.
import { readFileSync } from 'node:fs';
import { deriveMaterialChainPulse }
  from '../src/game/materialChains';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2597', num(GAME_VERSION) >= 2597,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32597-fish-chain-shop-count-test.ts'"));

function fixture(themes: string[]) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  s.cubes = s.cubes.map((c: any) => ({ ...c,
    themeId: null, secondThemeId: null, degraded: false,
    privateOwnerId: null, naturalFeature: null }));
  themes.forEach((theme, i) => {
    const cube = s.cubes.find((c: any) => c.id === 128 + i);
    Object.assign(cube, { themeId: theme,
      secondThemeId: null, owner: 'player' });
  });
  return s;
}
const chain = (s: any, id: string) =>
  deriveMaterialChainPulse(s).chains.find((c) => c.id === id);

// Proven lie: two generic shops, no sea, no fish caught.
let fish = chain(fixture(['shop', 'shop']), 'fish');
ok('two shops no sea: zero fish buildings',
  fish?.buildings === 0, JSON.stringify(fish));
ok('two shops no sea: honest no-building line',
  !!fish && fish.lineAr.includes('لا مبنى قائمًا بعد')
  && !fish.lineAr.includes('2 مبنيان'), fish?.lineAr);
ok('shop seats are not fish seats',
  fish?.staffedSeats === 0, JSON.stringify(fish));

// Sea counts; shops beside it do not inflate the chain.
fish = chain(fixture(['sea', 'shop', 'shop']), 'fish');
ok('one sea plus two shops: one fish building',
  fish?.buildings === 1, JSON.stringify(fish));
fish = chain(fixture(['sea', 'sea', 'shop']), 'fish');
ok('two seas plus shop: two fish buildings',
  fish?.buildings === 2, JSON.stringify(fish));

// Honest neighbour: dedicated clothing shop still counts
// for the clothes chain it actually serves.
const clothes = chain(fixture(['clothing_shop']), 'clothes');
ok('clothing shop still counts for clothes',
  clothes?.buildings === 1, JSON.stringify(clothes));

// Face law: every fish line under 12 words.
ok('fish lines under 12 words',
  !!fish && fish.lineAr.split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12), fish?.lineAr);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
