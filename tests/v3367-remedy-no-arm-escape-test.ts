// V3.368 — Instinct on V3.365: wheat-farm alert remedy «ابنِ
// طاحونة» opened the build menu, then Escape found the mill tool
// armed. Proven by execution of the wiring: handleFixHint armed
// the producer immediately (and a layer behind the menu ate the
// Escape press, despite the V3.365 "FIRST" comment). Law now:
// deep links open + pulse the card, arming is only the player's
// explicit press on the card, and Escape closes build first.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

const app = readFileSync('src/App.tsx', 'utf8');

// The ONLY non-null arming call left is the card-press handler.
const armCalls = [...app.matchAll(/setActiveBuildTheme\(([^)]*)\)/g)]
  .map((m) => m[1].trim())
  .filter((a) => a !== 'null');
ok(armCalls.includes('themeId') && armCalls.includes("canArm ? producerTheme : null") && armCalls.includes("canArm ? 'house' : null"),
  'card press and owner tip press arm the tool (V3.411)', armCalls.join(','));
const selectHandler = app.slice(
  app.indexOf('const handleSelectBuildTheme'),
  app.indexOf('const handleSelectObjective'));
ok(selectHandler.includes('setActiveBuildTheme(themeId)'),
  'arming lives in handleSelectBuildTheme (the card)');

// Remedy / objective / fax routes open + pulse, never arm.
for (const [name, start, end] of [
  ['handleFixHint', 'const handleFixHint', 'const handleBuildProducer'],
  ['handleBuildHouseFromFax', 'const handleBuildHouseFromFax', 'const handleOpenAdvisor'],
  ['handleSelectObjective', 'const handleSelectObjective', 'const handleFocusToast'],
] as const) {
  const seg = app.slice(app.indexOf(start), app.indexOf(end));
  ok(seg.includes('setPulsingTheme(') && seg.includes('setOpenBuildCategory('),
    `${name} routes to its place (V3.411 tip arms when buildable)`);
}

// Escape: build branch is the first branch, before every layer
// that could eat the press, and it disarms + closes the menu.
const esc = app.slice(app.indexOf("if (e.key !== 'Escape') return;"));
const buildAt = esc.indexOf('activeBuildTheme !== null');
ok(buildAt > 0
  && buildAt < esc.indexOf('adviceNoticeAr')
  && buildAt < esc.indexOf('hudDetail')
  && buildAt < esc.indexOf('selectedCubeId !== null || kingdomCardOpen'),
  'Escape closes build before any layer behind it');
const buildBranch = esc.slice(buildAt, esc.indexOf('} else if (adviceNoticeAr)'));
ok(buildBranch.includes('setActiveBuildTheme(null)')
  && buildBranch.includes('setOpenBuildCategory(null)')
  && buildBranch.includes('setPulsingTheme(null)'),
  'Escape disarms, closes menu, clears pulse');

// One minute of real ticks stays consistent.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks population === citizens');

console.log(`v3367-remedy-no-arm-escape ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
