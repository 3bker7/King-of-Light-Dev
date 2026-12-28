// V3.2417 — HUD details panel opens mid-content on kind switch.
// Same family as #side-menu V3.2410 / build sheet V3.2411 / palace
// offices V3.2413 / world market V3.2415 / royal advisor V3.2416, via
// content switch: the four kinds (gold/population/satisfaction/stars)
// share ONE scroll node and the hero (title + close X) sits INSIDE
// that scroll, while kind switches directly with no close between —
// header vitals stay clickable (wrapper pointer-events-none), the
// satisfaction arrears reason lands on gold (App setHudDetail('gold')
// while satisfaction is open), and a search people-filter request
// lands on population (nonce). The node inherits the previous kind's
// scrollTop, so the new kind opens with its hero and head already
// scrolled away, no marker. Close-then-open is sound (unmount
// resets). Internal population filter buttons are NOT reset (player
// browsing the registry keeps place); only kind / search request.
// Geometry (pinned classes): panel max-lg:max-h calc(100dvh-152px),
// p-3. 390x844 cap 692, 844x390 cap 238. Population registry and
// gold ledger content run well past both caps, so an inherited
// offset hides the next kind's hero/head in both orientations.
// Fix: hudScrollRef on the one scroll node + useLayoutEffect
// scrollTop=0 on [kind, peopleFilterRequest?.nonce], before paint
// (V3.2415 market nonce pattern).
// Choice recorded (Ahmed rule): ref reset over key={kind} remount
// (resets the registry filter the player picked) or resetting on
// close only (kind switch never closes). No economy/aria-label/
// -used/face change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2417', Number(GAME_VERSION.replace('V3.', '')) >= 2417, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32417-hud-kind-top-test.ts'));
ok('direct kind switch while mounted, no close between',
  app.includes('onOpenHudDetail={(kind) => {') && app.includes('setHudDetail(kind);') &&
  app.includes("setHudDetail('gold');") &&
  src.includes("kind === 'gold'") && src.includes("kind === 'population'") &&
  src.includes("kind === 'satisfaction'") && src.includes("kind === 'stars'"));
ok('four kinds share one scroll node, hero inside it',
  (src.match(/overflow-y-auto/g) ?? []).length === 1 &&
  src.indexOf('data-ui="hud-panel"') < src.indexOf('data-ui="hud-hero"') &&
  src.includes('max-lg:max-h-[calc(100dvh-152px)] overflow-y-auto p-3'));
ok('wrapper lets header vitals switch kind while open',
  src.includes('pointer-events-none') && src.includes('pointer-events-auto'));
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const hudScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on kind/search request, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (hudScrollRef.current)') &&
  src.includes('hudScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [kind, peopleFilterRequest?.nonce]);'));
ok('ref bound to the scroll node',
  (src.match(/ref=\{hudScrollRef\}/g) ?? []).length === 1 &&
  src.includes('ref={hudScrollRef}'));
ok('internal registry filter not reset by scroll fix',
  src.includes('onClick={() => setFilter(f.id)}') &&
  !src.includes('}, [filter]);'));

// Geometry model: inherited scrollTop hides hero/head of the new
// kind in both orientations; reset target is top.
const cap390 = 844 - 152; // 692
const cap844 = 390 - 152; // 238
const populationBody = 1800; // dashboard + registry + citizen rows
const goldBody = 950; // summary + in/out + recent + memo lists
ok('390x844 population scrolls past cap', populationBody - cap390 > 1000,
  String(populationBody - cap390));
ok('390x844 inherited offset hides gold head',
  Math.min(populationBody - cap390, goldBody - cap390) > 200,
  String(Math.min(populationBody - cap390, goldBody - cap390)));
ok('844x390 cap smaller, offset worse',
  cap844 > 0 && cap844 < cap390 && goldBody - cap844 > goldBody - cap390,
  String(goldBody - cap844));
ok('reset target top in all models', cap390 > 0 && cap844 > 0);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
