// V3.2687 — entry performance: the browser must
// discover the App import closure from the HTML,
// not after the boot chunk runs. Instinct live
// baseline V3.2683/V3.2684: cold entry button
// 3824ms, app-import up to 8080.4ms, long tasks
// 75-78% of cold entry. Source audit: main.tsx
// dynamic-imports App + initializeGame only after
// index (239,790 B) downloads, parses, executes,
// paints the welcome screen and yields; their
// static closure (App 975,858 + initializeGame
// 978,899 + citizens 368,542 + three.core
// 282,683 + goldLedger/openWorld 116,229 =
// 2,722,211 B raw) is invisible to the preload
// scanner until then — dist/index.html carried
// modulepreload for jsx-runtime only. Fix
// smallest: build plugin injects modulepreload
// links for exactly that closure (hashed names
// from the bundle) into generated index.html.
// Fetch timing only: same files, no extra bytes,
// no cap/identity/save/economy/face change.
// Firestore, Admin, WorldMap stay lazy and must
// never be preloaded here. (V3.2703: WorldCanvas
// joined as seventh chunk, low priority last —
// the entry gate save+world waits for its first
// frame, so it is not optional; see v32703.)
import { readFileSync, existsSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2687', num(GAME_VERSION) >= 2687,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32687-entry-modulepreload-test.ts'"));

const helperPath = 'scripts/entry-module-preload.mjs';
ok('preload helper exists', existsSync(helperPath));
if (existsSync(helperPath)) {
  const helper: any = await import('../scripts/entry-module-preload.mjs');
  const links: string[] = helper.entryModulePreloadLinks([
    'assets/index-AbC123.js',
    'assets/jsx-runtime-XyZ.js',
    'assets/App-DQ1txCBH.js',
    'assets/initializeGame-DW37ZITI.js',
    'assets/gameState-Yl4CqoS_.js',
    'assets/citizens-P7dfjcG4.js',
    'assets/three.core-CnQ6YQPD.js',
    'assets/goldLedger-DShU5YGS.js',
    'assets/openWorld-myAtbeKr.js',
    'assets/WorldCanvas-Cbzc4pOX.js',
    'assets/index.esm-BsnZrHqt.js',
    'assets/AdminConsolePanel-B6sn9jWV.js',
    'assets/WorldMapOverlay-D7J9Cvln.js',
    'assets/index-XeYia5mp.css',
  ]);
  // V3.2701: gameState split out of initializeGame and
  // joined the closure as the sixth chunk, high priority.
  // V3.2703: WorldCanvas joined as seventh, low, last.
  ok('exactly the seven chunks preloaded',
    links.length === 7, JSON.stringify(links));
  ok('App, initializeGame, gameState preloaded first, high',
    links[0].includes('/assets/App-')
      && links[0].includes('fetchpriority="high"')
      && links[1].includes('/assets/initializeGame-')
      && links[1].includes('fetchpriority="high"')
      && links[2].includes('/assets/gameState-')
      && links[2].includes('fetchpriority="high"'),
    JSON.stringify(links.slice(0, 3)));
  ok('shared closure chunks preloaded',
    ['citizens-', 'goldLedger-', 'openWorld-']
      .every((p) => links.some((l) => l.includes(`/assets/${p}`))),
    JSON.stringify(links));
  ok('WorldCanvas preloaded last, low priority',
    links[6].includes('/assets/WorldCanvas-')
      && links[6].includes('fetchpriority="low"'),
    JSON.stringify(links));
  ok('other lazy chunks never preloaded',
    !links.some((l) => /three\.core|index\.esm|AdminConsolePanel|WorldMapOverlay/.test(l)),
    JSON.stringify(links));
  ok('links are modulepreload with crossorigin',
    links.every((l) => l.includes('rel="modulepreload"')
      && l.includes('crossorigin')),
    JSON.stringify(links));
  const html = helper.injectEntryModulePreloads(
    '<html><head><title>x</title></head><body></body></html>',
    ['assets/App-A.js', 'assets/initializeGame-B.js']);
  ok('injection lands inside head, once',
    html.indexOf('modulepreload') > html.indexOf('<head>')
      && html.indexOf('modulepreload') < html.indexOf('</head>')
      && (html.match(/modulepreload/g) || []).length === 2,
    html);
  ok('injection is idempotent',
    helper.injectEntryModulePreloads(html,
      ['assets/App-A.js', 'assets/initializeGame-B.js']) === html);
}

const vite = readFileSync('vite.config.ts', 'utf8');
ok('vite build plugin injects from the bundle',
  vite.includes('entry-module-preload')
    && vite.includes('transformIndexHtml')
    && vite.includes('ctx.bundle')
    && vite.includes('injectEntryModulePreloads'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32687: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
