// V3.1204 — goals chip touchable on phone portrait (Instinct live:
// chip y108..152 sat under the menu pill y110..154, so tapping
// «أهداف اليوم» opened the menu instead of the goals panel).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const top = read('../src/components/TopBar.tsx');
const obj = read('../src/components/Objectives.tsx');

// V3.2311: measured --scene-top anchor, 158 floor.
const pillTop = top.includes('max-sm:portrait:top-[var(--scene-top,158px)]') ? 158 : -1;
// Chip row measured live at y108..152 (44px target); the folded
// menu pill must start below it, never over it.
ok('menu pill below goals chip row', pillTop >= 158, `top=${pillTop}`);
ok('menu pill still labelled', /<span>القائمة<\/span>/.test(top));
ok('goals chip 44px target kept', /data-ui="goals-chip" className="[^"]*min-h-11/.test(obj));
ok('goals chip opens goals', /aria-label="أهداف اليوم"/.test(obj));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1204, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31204 ok ${pass}/${pass}`);
if (fail) process.exit(1);
