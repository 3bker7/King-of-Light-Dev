// V3.1144 — story chapter/skip buttons were ~32px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
for (const cls of ['lore-chapter-box', 'lore-skip']) {
  const rule = css.match(new RegExp(`\\.${cls}\\{([^}]*)\\}`))?.[1] ?? '';
  ok(`${cls} 44px`, rule.includes('min-height:44px'), rule.slice(0, 80));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1144, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31144 ok ${pass}/${pass}`);
if (fail) process.exit(1);
