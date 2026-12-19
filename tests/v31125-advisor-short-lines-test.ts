// V3.1125 — advisor/header dynamic lines reached 12+ words once
// numbers are counted.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.replace(/\$\{[^}]*\}/g, ' 1 ').split(/\s+/).filter(w => /[\u0600-\u06FF0-9]/.test(w)).length;
const adv = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
const top = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
const lines = [...adv.matchAll(/`([^`\n]*(?:قرض|أسر بلا بيوت|طابور الإسكان)[^`\n]*)`/g)].map(m => m[1]);
ok('advisor lines found', lines.length >= 3, String(lines.length));
for (const l of lines) ok(`under 12: ${l.slice(0, 30)}`, words(l) < 12, `${words(l)}`);
const title = top.match(/title=\{`([^`]*مملكة[^`]*خبرة[^`]*)`\}/)?.[1] ?? '';
ok('header title under 12', title.length > 0 && words(title) < 12, `${words(title)}: ${title}`);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1125, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31125 ok ${pass}/${pass}`);
if (fail) process.exit(1);
