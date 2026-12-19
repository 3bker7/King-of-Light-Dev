// V3.1082 — bourse as a game home: hero strip, 44px buy/sell,
// 40px help target, pill badges.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const b = read('../src/components/BoursePanel.tsx');
ok('bourse hero strip', /data-ui="bourse-hero"/.test(b) && /game-hero/.test(b));
ok('no tiny buy/sell', !/flex-1 py-1 rounded-lg/.test(b));
ok('buy/sell 44px', (b.match(/flex-1 min-h-11/g) ?? []).length >= 4);
ok('help target 40px', /w-10 h-10 rounded-full border/.test(b));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1082, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31082 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
