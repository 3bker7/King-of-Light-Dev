// V3.1083 — world market as a game home: game-panel frame,
// hero header, 44px tabs/actions/inputs, 40px icon buttons.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const m = read('../src/components/MarketOverlay.tsx');
ok('market panel game-panel', /data-ui="market-panel"/.test(m) && /game-panel/.test(m));
ok('market hero header', /data-ui="market-hero"/.test(m) && /game-hero/.test(m));
ok('no tiny tab/action buttons', !/py-1\.5 px-2 rounded-lg text-xs/.test(m) && !/flex-1 py-1\.5 rounded-lg/.test(m));
ok('tabs/actions 44px', (m.match(/min-h-11/g) ?? []).length >= 6);
ok('icon buttons 40px', (m.match(/w-10 h-10 rounded-full/g) ?? []).length >= 2);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1083, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31083 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
