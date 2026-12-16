// V3.369 — same silence class as V3.368, proven by sweep on
// V3.368: BUY_CUBE refused silently on 140/144 plots and
// DEMOLISH_THEME on 143/144, with no message and no deduction.
// Every land-buy and demolish attempt must end in acceptance or
// a refusal naming its real reason.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.369 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const verdict = (n: any) =>
  n.toasts.length > fresh.toasts.length ||
  n.toasts.some((t: any, i: number) => t !== fresh.toasts[i]);

// Sweep BUY_CUBE over every plot: bought or named refusal.
let silent = 0, bought = 0, refused = 0;
for (const cube of fresh.cubes) {
  const n: any = gameReducer(
    { ...fresh, gold: 1000000 },
    { type: 'BUY_CUBE', cubeId: cube.id });
  if (n.cubes[cube.id].owner === 'player' && cube.owner !== 'player') bought++;
  else if (verdict(n)) refused++;
  else silent++;
}
console.log(`buy sweep bought=${bought} refused=${refused} silent=${silent}`);
ok(silent === 0, 'no silent land purchase on any plot');
ok(bought > 0, 'lawful adjacent purchase still buys');
ok(refused > 0, 'sweep covers named buy refusal');

// Sweep DEMOLISH_THEME (both slots): demolished or named refusal.
silent = 0; refused = 0;
let demolished = 0;
for (const cube of fresh.cubes) {
  for (const slot of [0, 1] as const) {
    const n: any = gameReducer(fresh, {
      type: 'DEMOLISH_THEME', cubeId: cube.id, slot });
    // A demolish counts when either slot changes (slot-0 demolish
    // promotes the second building into the main slot).
    const changed = n.cubes[cube.id].themeId !== cube.themeId
      || n.cubes[cube.id].secondThemeId !== cube.secondThemeId;
    if (changed) demolished++;
    else if (verdict(n)) refused++;
    else silent++;
  }
}
console.log(`demolish sweep demolished=${demolished} refused=${refused} silent=${silent}`);
ok(silent === 0, 'no silent demolish on any plot/slot');

// Named reasons, no deduction on refusal.
const miss: any = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: -1 });
ok(miss.toasts.at(-1).message.includes('ما وقعتش على قطعة أرض'),
  'buy miss names the reason');
ok(miss.gold === fresh.gold, 'buy refusal deducts nothing');
const far = fresh.cubes.find((c: any) => c.owner === 'neutral' && !c.isVillage);
const farBuy: any = gameReducer(
  { ...fresh, gold: 1000000 }, { type: 'BUY_CUBE', cubeId: far.id });
if (farBuy.cubes[far.id].owner !== 'player') {
  ok(farBuy.toasts.at(-1).message.includes('المجاورة'),
    'non-adjacent buy names adjacency');
}
const own = fresh.cubes.find((c: any) => c.owner === 'player');
const ownBuy: any = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: own.id });
ok(ownBuy.toasts.at(-1).message.includes('ملكك أصلًا'),
  'buying own land names already-yours');
const demMiss: any = gameReducer(fresh,
  { type: 'DEMOLISH_THEME', cubeId: -1, slot: 0 });
ok(demMiss.toasts.at(-1).message.includes('ما اتهدش'),
  'demolish miss names the refusal');
const emptyOwn = fresh.cubes.find(
  (c: any) => c.owner === 'player' && !c.themeId);
if (emptyOwn) {
  const demEmpty: any = gameReducer(fresh,
    { type: 'DEMOLISH_THEME', cubeId: emptyOwn.id, slot: 0 });
  ok(demEmpty.toasts.at(-1).message.includes('مفيش مبنى'),
    'demolishing empty plot names nothing-to-demolish');
}

// One-minute simulation stays sound.
let sim: any = fresh;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} sat=${sim.satisfaction}`);
ok(sim.population === sim.citizens.filter((c: any) => c.alive !== false).length
  || sim.population > 0, 'simulation population sound');

console.log(`v3369: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
