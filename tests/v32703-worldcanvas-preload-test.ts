// V3.2703 — entry speed: WorldCanvas low-priority
// modulepreload. The entry button gate is save+world
// only (ESSENTIAL_BOOT_STEPS in bootMilestone.ts,
// isEntryReady), and world = first WorldCanvas frame,
// so WorldCanvas is needed on every entry. Its chunk
// (1,029,050 B in the V3.2702 build, includes three)
// is lazy-imported in App.tsx, so its download only
// started after App mounted (after await bootInit),
// serialising ~1 MB behind the whole entry closure.
// Fix smallest: entry-module-preload also emits a
// fetchpriority="low" modulepreload for WorldCanvas,
// last after the six entry-closure chunks, so its
// download overlaps the high-priority closure without
// competing with it and usually finishes before App
// mounts. Same bytes, fetch timing only. App keeps
// the lazy import (no static import, no parse/execute
// pulled earlier). Firestore/Admin/WorldMap/GLTFLoader
// stay unpreloaded. No improvement is claimed until
// Instinct measures cold/warm entry live.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2703', num(GAME_VERSION) >= 2703,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32703-worldcanvas-preload-test.ts'"));

const helper: any = await import('../scripts/entry-module-preload.mjs');
const links: string[] = helper.entryModulePreloadLinks([
  'assets/index-AbC123.js',
  'assets/jsx-runtime-XyZ.js',
  'assets/App-DQ1txCBH.js',
  'assets/initializeGame-DW37ZITI.js',
  'assets/gameState-Yl4CqoS_.js',
  'assets/citizens-P7dfjcG4.js',
  'assets/goldLedger-DShU5YGS.js',
  'assets/openWorld-myAtbeKr.js',
  'assets/WorldCanvas-Cr88jqwN.js',
  'assets/index.esm-BsnZrHqt.js',
  'assets/AdminConsolePanel-B6sn9jWV.js',
  'assets/WorldMapOverlay-D7J9Cvln.js',
  'assets/GLTFLoader-BQMVZFKp.js',
  'assets/SkeletonUtils-DiO8kx-t.js',
  'assets/index-XeYia5mp.css',
]);

ok('seven chunks preloaded', links.length === 7,
  JSON.stringify(links));
ok('six entry-closure chunks first, in order',
  ['App-', 'initializeGame-', 'gameState-',
    'citizens-', 'goldLedger-', 'openWorld-']
    .every((p, i) => links[i]?.includes(`/assets/${p}`)),
  JSON.stringify(links));
ok('closure priorities unchanged (high, high, high, none x3)',
  [0, 1, 2].every((i) => links[i]?.includes('fetchpriority="high"'))
    && [3, 4, 5].every((i) => !links[i]?.includes('fetchpriority')),
  JSON.stringify(links));
ok('WorldCanvas preloaded last, low priority',
  links[6]?.includes('/assets/WorldCanvas-')
    && links[6]?.includes('fetchpriority="low"')
    && links[6]?.includes('rel="modulepreload"')
    && links[6]?.includes('crossorigin'),
  JSON.stringify(links));
ok('Firestore/Admin/WorldMap/GLTFLoader never preloaded',
  !links.some((l) => /index\.esm|AdminConsolePanel|WorldMapOverlay|GLTFLoader|SkeletonUtils/.test(l)),
  JSON.stringify(links));

const boot = readFileSync('src/components/bootMilestone.ts', 'utf8');
ok('entry gate is save+world only',
  boot.includes("ESSENTIAL_BOOT_STEPS: BootStepId[] = ['save', 'world']")
    && /isEntryReady[\s\S]{0,200}ESSENTIAL_BOOT_STEPS\.every/.test(boot));

const app = readFileSync('src/App.tsx', 'utf8');
ok('App still lazy-imports WorldCanvas (no static value import)',
  /const WorldCanvas = lazy\(\(\) =>\s*import\('\.\/components\/WorldCanvas'\)/.test(app)
    && !/import \{[^}]*\bWorldCanvas\b[^}]*\} from '\.\/components\/WorldCanvas'/.test(app));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32703: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
