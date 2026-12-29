// V3.2910 — build advice names cost, workers, land and chain place.
import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2910', Number(GAME_VERSION.replace('V3.', '')) >= 2910, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32910-advisor-recommendation-plan-test.ts'"));
const s: any = createFreshGameState(Date.UTC(2026, 11, 29, 12));
s.cubes = s.cubes.map((c: any) => ({
  ...c,
  themeId: c.themeId === 'shop' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'shop' ? null : c.secondThemeId,
}));
const step: any = deriveFirstStep(s, 1);
ok('build recommendation reached', step.action?.type === 'arm_theme', JSON.stringify(step));
ok('cost named', String(step.costAr ?? '').includes('60 ذهب'), step.costAr);
ok('workers and land named', String(step.planAr ?? '').includes('عامل') && String(step.planAr ?? '').includes('أرض'), step.planAr);
ok('chain place named gather manufacture trade', /جمع/.test(step.planAr ?? '') && /تصنيع/.test(step.planAr ?? '') && /تجارة/.test(step.planAr ?? ''), step.planAr);
for (const part of String(step.planAr ?? '').split('\n')) {
  ok('plan line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
}
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('plan shown in advisor panel', overlay.includes('step.planAr'));
ok('plan shown in advice pill', app.includes('step.planAr'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
