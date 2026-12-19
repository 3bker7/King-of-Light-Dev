// V3.1153 — land-sale decree projection was one 12+ word line, and
// multi-line decree projections collapsed in the advisor register.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const gs = readFileSync('src/game/gameState.ts', 'utf8');
const m = gs.match(/`إيراد فوري[^`]*`/);
ok('land-sale projection found', Boolean(m));
const lines = (m?.[0] ?? '').replace(/`/g, '').replace(/\$\{[^}]*\}/g, 'رقم').split('\\n');
ok('each visible line under 12 words', lines.every((l) => l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12), lines.join(' | '));
ok('sale and tax still named', lines.join(' ').includes('إيراد فوري') && lines.join(' ').includes('ضريبة مشروع'));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('decree projection keeps line breaks', /className="text-\[#4F3F2B\] font-bold whitespace-pre-line">\s*<span className="text-\[#8A5F12\]/.test(adv));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1153, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31153 ok ${pass}/${pass}`);
if (fail) process.exit(1);
