// V3.2593 — every stopped chain building names its blocker.
// The eleven newer chain buildings (orchard..gear_workshop)
// were missing from the storage/input/water/warehouse blocker
// maps, so a staffed sheep pasture with no crops (and every
// sibling stall) returned blockerAr: null and no remedy —
// the panel named the missing condition but no red blocker
// sentence, no deep-link, and no shortage stamp.
import { readFileSync } from 'node:fs';
import {
  BLOCKER_SENTENCES, CHAIN_RECIPES,
  getChainOperatingConditions, normalizeStore,
  remediesForBlocker,
} from '../src/game/chains';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2593', num(GAME_VERSION) >= 2593,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32593-chain-blocker-sentences-test.ts'"));

// Exhaustive: every condition every recipe can emit (full
// output store + empty inputs/warehouse) carries a key with
// a real sentence, each line under 12 words.
let missing: string[] = [];
let longLines: string[] = [];
for (const [theme, recipe] of Object.entries(CHAIN_RECIPES)) {
  if (!recipe) continue;
  const store: any = normalizeStore({});
  store[recipe.outputResource] = 600;
  const conds = getChainOperatingConditions({
    themeId: theme as any, store, warehouse: {} as any,
    staffed: true, degraded: false, hasBroker: true,
  });
  for (const c of conds) {
    const sentence = BLOCKER_SENTENCES[c.blockerKey];
    if (!sentence) missing.push(`${theme}:${c.labelAr}`);
    else for (const line of sentence.split('\n'))
      if (line.split(/\s+/).filter(Boolean).length >= 12)
        longLines.push(`${theme}:${line}`);
  }
}
ok('every chain stall has a blocker sentence',
  missing.length === 0, missing.join(' | '));
ok('new blocker lines under 12 words',
  longLines.length === 0, longLines.join(' | '));

// The audited case: staffed sheep pasture, no crops.
const sheep = getChainOperatingConditions({
  themeId: 'sheep_pasture' as any,
  store: normalizeStore({}), warehouse: {} as any,
  staffed: true, degraded: false, hasBroker: true,
});
ok('sheep without crops names pasture and crops',
  sheep.length === 1 && sheep[0].state === 'no_input' &&
  (BLOCKER_SENTENCES[sheep[0].blockerKey] ?? '')
    .includes('مرعى أغنام الصوف') &&
  (BLOCKER_SENTENCES[sheep[0].blockerKey] ?? '')
    .includes('خضروات'),
  JSON.stringify(sheep));
ok('sheep blocker carries a remedy',
  remediesForBlocker(sheep[0]?.blockerKey).length >= 1,
  sheep[0]?.blockerKey);

// Fed sheep: no stall invented.
ok('fed sheep has no condition',
  getChainOperatingConditions({
    themeId: 'sheep_pasture' as any,
    store: normalizeStore({ crops: 1 } as any),
    warehouse: {} as any,
    staffed: true, degraded: false, hasBroker: true,
  }).length === 0);

// Multi-input warehouse stalls name the actually missing
// good, not the sibling input.
const glassWood = getChainOperatingConditions({
  themeId: 'glass_furnace' as any,
  store: normalizeStore({}),
  warehouse: { stone: 5, wood: 0 } as any,
  staffed: true, degraded: false, hasBroker: true,
});
ok('glass missing only wood names wood',
  glassWood.length === 1 &&
  (BLOCKER_SENTENCES[glassWood[0].blockerKey] ?? '')
    .includes('خشب'),
  JSON.stringify(glassWood));
const gearCopper = getChainOperatingConditions({
  themeId: 'gear_workshop' as any,
  store: normalizeStore({}),
  warehouse: { steel: 5, copper: 0 } as any,
  staffed: true, degraded: false, hasBroker: true,
});
ok('gear missing only copper names copper',
  gearCopper.length === 1 &&
  (BLOCKER_SENTENCES[gearCopper[0].blockerKey] ?? '')
    .includes('نحاس'),
  JSON.stringify(gearCopper));

// Remedy labels are verbatim in their sentences (deep-link
// law) for every new key that offers one.
let badRemedy: string[] = [];
for (const key of Object.keys(BLOCKER_SENTENCES))
  for (const r of remediesForBlocker(key))
    if (!BLOCKER_SENTENCES[key].replace(/\n/g, ' ')
      .includes(r.labelAr))
      badRemedy.push(`${key}:${r.labelAr}`);
ok('remedy labels verbatim in sentences',
  badRemedy.length === 0, badRemedy.join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
