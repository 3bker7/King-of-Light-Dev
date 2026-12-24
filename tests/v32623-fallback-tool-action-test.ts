// V3.2623 — procedural fallback body carried the wrong
// hand tool for the real work. Tend crews (kiln/furnace
// miner, weaver/factory/tannery shopkeeper, pasture/
// orchard/grove farmer) still held pickaxe/ledger/hoe;
// hammer/saw shopkeeper crews held a ledger. Owner law
// 2026-12-23: real animation for the real action. The
// hand tool now follows actionForRole when the work
// theme is known; unknown theme keeps the legacy role
// tool (visitor/camp/advisor bodies invent nothing).
import { readFileSync } from 'node:fs';
import { actionForRole } from '../src/world3d/actionPose';
import { fallbackToolFor } from '../src/world3d/peopleAgents';
import { professionForTheme } from '../src/game/citizenLook';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2623', num(GAME_VERSION) >= 2623,
  GAME_VERSION);
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32623-fallback-tool-action-test.ts'"));
ok('tool switch reads fallbackToolFor',
  /switch \(fallbackToolFor\(role, workThemeId\)\)/.test(src));
ok('sync spawn/rebuild pass work theme',
  (src.match(/spec\.workSpot\?\.themeId/g) ?? []).length >= 3);
ok('pharaonic rebuild passes work theme',
  src.includes('agent.workSpot?.themeId'));
ok('sync signature carries work theme',
  src.includes('${s.workSpot.cubeId}:${s.workSpot.themeId}:'));
ok('tool change rebuilds body',
  src.includes('existing.toolKey !== desiredTool'));

const tool = (theme: string) =>
  fallbackToolFor(professionForTheme(theme as never) ?? '', theme);

// Tend crews: no contradicting tool in hand.
for (const theme of ['brick_kiln', 'glass_furnace',
  'steel_furnace', 'weaver', 'clothing_factory', 'tannery',
  'pasture', 'sheep_pasture', 'orchard', 'palm_grove',
  'apiary', 'rubber_grove']) {
  ok(`${theme} tends with empty hands`,
    actionForRole(professionForTheme(theme as never) ?? '', theme)
      === 'tend' && tool(theme) === 'none', tool(theme));
}
// Hammer/saw crews wearing shopkeeper/miner: no ledger/pick.
for (const theme of ['shoe_workshop', 'blacksmith',
  'workshop', 'gear_workshop', 'carpenter']) {
  ok(`${theme} no ledger/pickaxe`,
    tool(theme) === 'none', tool(theme));
}
// Real tool work keeps its tool.
for (const theme of ['farm', 'wheat_farm', 'cotton_farm',
  'flax_farm', 'tea_farm']) {
  ok(`${theme} keeps hoe`, tool(theme) === 'hoe', tool(theme));
}
// V3.2634: oil_well left this list — pump tending
// takes empty hands, no pickaxe (v32634).
// V3.2638: gem_mine left this list — sorting/
// polishing takes empty hands, no pickaxe (v32638).
for (const theme of ['coal_mine', 'iron_mine', 'copper_mine',
  'gold_mine', 'quarry']) {
  ok(`${theme} keeps pickaxe`, tool(theme) === 'pickaxe',
    tool(theme));
}
for (const theme of ['shop', 'grand_market', 'clothing_shop',
  'jeweler']) {
  ok(`${theme} keeps ledger`, tool(theme) === 'ledger',
    tool(theme));
}
ok('bakery keeps tray', tool('bakery') === 'tray');
ok('restaurant keeps tray', tool('restaurant') === 'tray');
ok('palace guard keeps lantern', tool('palace') === 'lantern');
ok('forest keeps log', tool('forest') === 'log');
ok('mill no hand tool', tool('mill') === 'none');
ok('sea rod is kit, no hand tool', tool('sea') === 'none');
ok('clinic manager keeps scroll', tool('clinic') === 'scroll');
// Unknown theme: legacy role tool, nothing invented/stripped.
ok('unknown farmer keeps hoe',
  fallbackToolFor('farmer') === 'hoe');
ok('unknown miner keeps pickaxe',
  fallbackToolFor('miner') === 'pickaxe');
ok('unknown shopkeeper keeps ledger',
  fallbackToolFor('shopkeeper') === 'ledger');
ok('unknown manager keeps scroll',
  fallbackToolFor('manager') === 'scroll');
ok('child no tool', fallbackToolFor('child') === 'none');
ok('woman no tool', fallbackToolFor('woman') === 'none');
// Same role, theme change flips the tool (rebuild trigger).
ok('farmer farm->orchard flips hoe->none',
  fallbackToolFor('farmer', 'farm') === 'hoe' &&
  fallbackToolFor('farmer', 'orchard') === 'none');
ok('shopkeeper shop->weaver flips ledger->none',
  fallbackToolFor('shopkeeper', 'shop') === 'ledger' &&
  fallbackToolFor('shopkeeper', 'weaver') === 'none');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
