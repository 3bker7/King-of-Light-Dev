// V3.1123 — sound toggle, cancel-build and neighbour-visit were
// ~24-32px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const targets: Array<[string, string]> = [
  ['Modals.tsx', 'onClick={onToggleMute}'],
  ['WorldCanvas.tsx', 'onClick={onCancelBuild}'],
  ['WorldMapOverlay.tsx', 'onClick={() => onVisitKingdom(k)}'],
];
for (const [f, anchor] of targets) {
  const src = readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
  const at = src.indexOf(anchor);
  const around = at >= 0 ? src.slice(Math.max(0, at - 200), at + 400) : '';
  const classes = [...around.matchAll(/className=(?:\{`([^`]*)`|"([^"]*)")/g)].map(m => m[1] ?? m[2] ?? '');
  const cls = classes.find(c => c.includes('min-h-11')) ?? classes[0] ?? '';
  ok(`${f} ${anchor} 44px`, cls.includes('min-h-11'), cls.slice(0, 60));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1123, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31123 ok ${pass}/${pass}`);
if (fail) process.exit(1);
