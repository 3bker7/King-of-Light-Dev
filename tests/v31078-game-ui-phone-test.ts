// V3.1078 — owner: UI/UX and menus feel like a dashboard, not a game.
// Phone slice: citizen hero + need tiles, icon-first HUD vitals,
// labelled bottom homes. Structural guard + word law + 60 ticks.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const card = read('../src/components/CitizenCard.tsx');
const top = read('../src/components/TopBar.tsx');
const dock = read('../src/components/BuildDock.tsx');
const css = read('../src/index.css');

ok('citizen hero present', /data-ui="citizen-hero"/.test(card));
ok('citizen need tiles present', /data-ui="need-tiles"/.test(card) && /grid-cols-2/.test(card));
ok('need bars present', (card.match(/data-need-bar/g) ?? []).length >= 1 && /width: `\$\{Math\.max\(0, Math\.min\(100/.test(card));
ok('hero mood chip', /data-ui="mood-chip"/.test(card));
ok('hud vitals icon-first on portrait', /data-ui="hud-vitals"/.test(top) && /max-sm:portrait:hidden/.test(top));
ok('hud satisfaction face visible portrait', !/SatisfactionIcon className=\{`w-4 h-4 max-sm:portrait:hidden/.test(top));
ok('bottom homes labelled', /data-ui="bottom-homes"/.test(dock) && /STRINGS\.categories\[cat\]/.test(dock) && /text-\[9px\]/.test(dock));
ok('bottom homes taller touch target', /h-\[64px\]/.test(dock));
ok('game panel style present', /\.game-panel/.test(css) && /\.game-chip/.test(css));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1078, GAME_VERSION);

let sim: any = createFreshGameState(42);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100, String(sim.satisfaction));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31078 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
