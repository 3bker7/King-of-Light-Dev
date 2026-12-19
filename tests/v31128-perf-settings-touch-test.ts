// V3.1128 — settings performance buttons (save measurement,
// graphics quality modes, overlay toggle) were ~28px targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
for (const [name, re] of [
  ['export', /onClick=\{exportPerfJson\}[\s\S]{0,120}?className="([^"]*)"/],
  ['quality mode', /onClick=\{\(\) => onQualityModeChange\(mode\)\}[\s\S]{0,120}?className=\{`([^`]*)`/],
  ['overlay toggle', /onClick=\{onToggleOverlay\}[\s\S]{0,120}?className=\{`([^`]*)`/],
] as const) {
  const c = src.match(re)?.[1] ?? '';
  ok(`${name} 44px`, c.includes('min-h-11'), c.slice(0, 60));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1128, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31128 ok ${pass}/${pass}`);
if (fail) process.exit(1);
