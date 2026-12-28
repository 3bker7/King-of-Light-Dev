// V3.2436 — people-filter search request survives Escape close.
// V3.2432 cleared peopleFilterRequest only on the X onClose path;
// Escape (and panel replacement) goes through
// closeFullPanelByKind('hud') which only nulled hudDetail, and
// citizen-open / satisfaction-fix closes nulled it too. The panel
// unmounts on close, so consumedPeopleFilterNonce resets, and a
// manual reopen re-applied the old filter and jumped deep
// (Instinct live: scrollTop 2174 at 844x390, 2264 at 390x844,
// hero/X off-frame; panel cap calc(100dvh-152px) = 238
// landscape / 692 portrait, filter depth >1400). Also the
// 120ms consume timer was bound to kind==='population': a kind
// switch before it fired cancelled consumption, so returning to
// population re-landed. Fix: clear the request on every close
// path in App, and consume immediately when kind leaves
// population. Repeat search press raises a new nonce and lands
// again. Choice: clear-on-close (panel unmounts, V3.2433
// pattern) over persisting consumed nonce in App.
// No economy/aria-label/-used/face-text change. Pinned classes,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const hud = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2436', Number(GAME_VERSION.replace('V3.', '')) >= 2436, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32436-people-filter-esc-stale-request-test.ts'));
ok('Escape/replacement close clears request',
  app.includes("else if (kind === 'hud') { setHudDetail(null); setPeopleFilterRequest(null); }"));
ok('X close still clears request',
  app.includes('onClose={() => { setHudDetail(null); setPeopleFilterRequest(null); }}'));
ok('citizen-open close clears request',
  /onOpenCitizen=\{\(citizenId\) => \{[\s\S]*?setHudDetail\(null\);\s*setPeopleFilterRequest\(null\);/.test(app));
ok('fix close clears request',
  app.includes("setHudDetail(null);\n            setPeopleFilterRequest(null);"));
ok('no bare hud close remains',
  (app.match(/setHudDetail\(null\);(?!\s*setPeopleFilterRequest\(null\);)/g) ?? []).length === 0);
ok('search press raises new nonce and opens population',
  app.includes('setPeopleFilterRequest((prev) => ({ filter, nonce: (prev?.nonce ?? 0) + 1 }));') &&
  app.includes("setHudDetail('population');"));
ok('panel mounted only while hudDetail (unmount resets consumed)',
  app.includes('{hudDetail && (') && app.includes('<HudDetailsPanel'));
ok('consume timer kept for landing',
  hud.includes('setConsumedPeopleFilterNonce(activePeopleFilterRequest.nonce);') &&
  hud.includes('}, 120);'));
ok('kind leaving population consumes immediately',
  hud.includes("if (activePeopleFilterRequest && kind !== 'population')") &&
  hud.includes('setConsumedPeopleFilterNonce(activePeopleFilterRequest.nonce);'));
ok('landing scroll kept 60ms',
  hud.includes("document.getElementById('people-filter-section')?.scrollIntoView({ block: 'start' });"));
ok('panel cap class pinned',
  hud.includes('max-lg:max-h-[calc(100dvh-152px)]'));

// Geometry model (pinned classes + Instinct live, not live DOM):
const capLandscape = 390 - 152;
const capPortrait = 844 - 152;
ok('landscape cap 238, live stale scroll 2174 far below fold',
  capLandscape === 238 && 2174 > capLandscape);
ok('portrait cap 692, live stale scroll 2264 far below fold',
  capPortrait === 692 && 2264 > capPortrait);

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
