// V3.1130 — fullscreen toggle/retry/dismiss buttons were 40px
// targets, under the 44px player touch standard used elsewhere.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/FullscreenControls.tsx', import.meta.url), 'utf8');
for (const [name, re] of [
  ['toggle', /onClick=\{\(e\) => \{\s*\n\s*e\.stopPropagation\(\);\s*\n\s*void controller\.toggle\(\);\s*\n\s*\}\}\s*\n\s*className="([^"]*)"/],
  ['dismiss', /aria-label="إغلاق"[\s\S]{0,300}?className="([^"]*)"/],
  ['retry', /void controller\.request\(\);\s*\n\s*\}\}\s*\n\s*className="([^"]*)"/],
] as const) {
  const c = src.match(re)?.[1] ?? '';
  ok(`${name} 44px`, c.includes('min-h-11') || (c.includes('h-11') && c.includes('w-11')), c.slice(0, 60));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1130, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31130 ok ${pass}/${pass}`);
if (fail) process.exit(1);
