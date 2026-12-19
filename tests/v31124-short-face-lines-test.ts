// V3.1124 — two player-face lines reached 12+ words: sign-out save
// error (12) and header level aria-label (13 with numbers).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.replace(/\$\{[^}]*\}/g, ' 1 ').split(/\s+/).filter(w => /[\u0600-\u06FF0-9]/.test(w)).length;
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const signOut = app.match(/setAuthError\('([^']*قبل الخروج[^']*)'\)/)?.[1] ?? '';
ok('sign-out save line found', signOut.length > 0);
ok('sign-out save line under 12 words', words(signOut) < 12, `${words(signOut)}: ${signOut}`);
const top = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
const aria = top.match(/aria-label=\{`([^`]*مستوى المملكة[^`]*)`\}/)?.[1]
  ?? top.match(/aria-label=\{`([^`]*مملكة[^`]*خبرة[^`]*)`\}/)?.[1] ?? '';
ok('header level aria found', aria.length > 0);
ok('header level aria under 12 words', words(aria) < 12, `${words(aria)}: ${aria}`);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1124, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31124 ok ${pass}/${pass}`);
if (fail) process.exit(1);
