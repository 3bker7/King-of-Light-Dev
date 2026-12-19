// V3.1245 — smarter advisor: sick/clinic priority in first step,
// build cost + shortage declared on the advice card, one press arms.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const base: any = createFreshGameState(7);
// housed, watered, fed kingdom with sick citizens and no clinic
const sickState: any = structuredClone(base);
sickState.citizens = sickState.citizens.map((c: any, i: number) => ({ ...c, illness: i < 3 ? { stage: 1 } : null }));
const step = deriveFirstStep(sickState, 2);
ok('sick priority named', step.id === 'clinic' || /عيادة|مرضى/.test(step.titleAr + step.reasonAr), step.titleAr);
ok('cost declared', typeof (step as any).costAr === 'string' && (step as any).costAr.length > 0, JSON.stringify(step));
ok('cost line short', ((step as any).costAr ?? '').split(/\s+/).length < 12);
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('card shows cost', overlay.includes('step.costAr'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1245, GAME_VERSION);
let sim: any = base; const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31245 ok ${pass}/${pass}`);
if (fail) process.exit(1);
