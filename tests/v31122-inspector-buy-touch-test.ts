// V3.1122 — inspector close buttons were 28px and bulk-buy /
// land-build confirm+cancel were ~28-32px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok('no 28px inspector buttons', !inspector.includes('w-7 h-7'));
const closes = [...inspector.matchAll(/aria-label=\{STRINGS\.modals\.close\}[\s\S]{0,200}?className="([^"]*)"/g)].map(m => m[1]);
ok('inspector closes 44px', closes.length >= 2 && closes.every(c => c.includes('w-11') && c.includes('h-11')), closes.join(' | '));
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
for (const anchor of ['onClick={handleConfirmBulkBuy}', 'onClick={handleConfirmLandBuild}', 'onClick={handleCancelLandBuild}']) {
  const at = app.indexOf(anchor);
  const cls = at >= 0 ? (app.slice(at, at + 400).match(/className="([^"]*)"/)?.[1] ?? '') : '';
  ok(`${anchor} 44px`, cls.includes('min-h-11'), cls.slice(0, 60));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1122, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31122 ok ${pass}/${pass}`);
if (fail) process.exit(1);
