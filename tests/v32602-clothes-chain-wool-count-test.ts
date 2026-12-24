// V3.2602 — clothes chain pulse omitted the sheep
// pasture (wool, the weaver's third fiber) from both
// its building list and its goods list: a kingdom with
// only a sheep pasture printed «سلسلة الملابس: لا مبنى
// قائمًا بعد» and wool stock counted zero, while the
// advisor gather list (V3.2586) already ranks it first.
// Pasture (lamb/beef/hide) stays leather, not clothes.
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
ok('version at least V3.2602', num(GAME_VERSION) >= 2602,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32602-clothes-chain-wool-count-test.ts'"));

function fixture(themes: string[], wool = 0) {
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
  s.warehouse = { ...s.warehouse, wool };
  return s;
}
const chain = (s: any, id: string) =>
  deriveMaterialChainPulse(s).chains.find((c) => c.id === id);

// Proven lie: sheep pasture alone is a clothes building.
let clothes = chain(fixture(['sheep_pasture']), 'clothes');
ok('sheep pasture counts for clothes',
  clothes?.buildings === 1, JSON.stringify(clothes));
ok('no false no-building line beside sheep pasture',
  !!clothes && !clothes.lineAr.includes('لا مبنى قائمًا بعد'),
  clothes?.lineAr);

// Wool stock is clothes-chain stock.
clothes = chain(fixture(['sheep_pasture'], 7), 'clothes');
ok('wool stock counted in clothes chain',
  (clothes?.stockUnits ?? 0) >= 7, JSON.stringify(clothes));

// Honest neighbours: meat pasture is leather, not clothes;
// dedicated clothing shop still counts.
clothes = chain(fixture(['pasture']), 'clothes');
ok('meat pasture not a clothes building',
  clothes?.buildings === 0, JSON.stringify(clothes));
const leather = chain(fixture(['pasture']), 'leather');
ok('meat pasture still counts for leather',
  leather?.buildings === 1, JSON.stringify(leather));
clothes = chain(fixture(['clothing_shop', 'sheep_pasture']),
  'clothes');
ok('shop plus sheep pasture: two clothes buildings',
  clothes?.buildings === 2, JSON.stringify(clothes));

// Face law: every clothes line under 12 words.
ok('clothes lines under 12 words',
  !!clothes && clothes.lineAr.split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12), clothes?.lineAr);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
