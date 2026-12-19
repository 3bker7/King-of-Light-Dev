// V3.1081 — bank home as a game panel: shared game-panel frame,
// hero header, 44px primary actions/term chips/input.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const bank = read('../src/components/BankOverlay.tsx');
ok('bank panel game-panel', /data-ui="bank-panel"/.test(bank) && /game-panel/.test(bank));
ok('bank hero header', /data-ui="bank-hero"/.test(bank) && /game-hero/.test(bank));
ok('no small primary buttons', !/w-full py-2(\.5)? px-/.test(bank));
ok('primary actions 44px', (bank.match(/w-full min-h-11/g) ?? []).length >= 3);
ok('term chips 44px', /min-h-11 rounded-full font-black/.test(bank));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1081, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31081 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
