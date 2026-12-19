// V3.1105 — palace office buttons + advisor supply buttons become 44px targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
const advisor = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
for (const office of ['labor', 'housing', 'marriage', 'police']) {
  const m = inspector.match(new RegExp(`onOpenOffice\\('${office}'\\)[^>]*className="([^"]*)"`));
  ok(`office ${office} found`, Boolean(m));
  ok(`office ${office} 44px`, /min-h-11/.test(m?.[1] ?? ''), m?.[1]);
}
for (const action of ['deliver', 'settle']) {
  const m = advisor.match(new RegExp(`onSupplyContract\\('${action}', c\\.id\\)[\\s\\S]*?className="([^"]*)"`));
  ok(`supply ${action} found`, Boolean(m));
  ok(`supply ${action} 44px`, /min-h-11/.test(m?.[1] ?? ''), m?.[1]);
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1105, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31105 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
