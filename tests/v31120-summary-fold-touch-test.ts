// V3.1120 — remaining details summaries + header fold buttons were
// small touch targets on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
for (const f of ['BuildDock', 'EntryScreen', 'Inspector', 'Objectives', 'MaterialRequirementsCard']) {
  const src = read(`../src/components/${f}.tsx`);
  const summaries = src.match(/<summary className="([^"]*)"/g) ?? [];
  ok(`${f} summaries 44px`, summaries.length > 0 && summaries.every((s) => s.includes('min-h-11')), summaries.join(' | '));
}
const top = read('../src/components/TopBar.tsx');
const folds = top.match(/className="header-fold-btn[^"]*"/g) ?? [];
ok('fold buttons exist', folds.length >= 2, String(folds.length));
ok('fold buttons 44px', folds.every((s) => s.includes('min-h-11') && s.includes('min-w-11')), folds.join(' | '));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1120, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31120 ok ${pass}/${pass}`);
if (fail) process.exit(1);
