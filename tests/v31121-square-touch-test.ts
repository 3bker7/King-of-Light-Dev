// V3.1121 — small square icon buttons (search close, map zoom,
// canvas tools, news/details close) were 32–36px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const targets: Array<[string, string]> = [
  ['BuildDock.tsx', 'aria-label="إغلاق البحث"'],
  ['DevNewsPanel.tsx', 'aria-label="إغلاق"'],
  ['WorldCanvas.tsx', 'aria-label={STRINGS.world3d.zoomIn}'],
  ['WorldCanvas.tsx', 'aria-label={STRINGS.world3d.zoomOut}'],
  ['WorldMapOverlay.tsx', 'aria-label="تكبير"'],
  ['WorldMapOverlay.tsx', 'aria-label="تصغير"'],
];
const offenders: string[] = [];
for (const [f, anchor] of targets) {
  const src = readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');
  const at = src.indexOf(anchor);
  const cls = at >= 0 ? (src.slice(at, at + 400).match(/className="([^"]*)"/)?.[1] ?? '') : '';
  if (!cls.includes('w-11') || !cls.includes('h-11')) offenders.push(`${f} ${anchor}: ${cls.slice(0, 50)}`);
}
ok('no sub-44 square buttons', offenders.length === 0, offenders.join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1121, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31121 ok ${pass}/${pass}`);
if (fail) process.exit(1);
