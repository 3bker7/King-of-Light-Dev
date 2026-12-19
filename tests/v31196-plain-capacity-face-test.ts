// V3.1196 — no raw code words in capacity/shipment refusal reasons.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

// Only Arabic player-facing string literals (lines carrying Arabic).
const arabicLines = (src: string) => src.split('\n')
  .filter((l) => /[\u0600-\u06FF]/.test(l) && !l.trim().startsWith('//') && !l.trim().startsWith('*'))
  .map((l) => l.replace(/\$\{[^}]*\}/g, '')); // interpolations are code, not face text

for (const [name, path] of [
  ['capacity ledger', '../src/game/capacityLedger.ts'],
  ['storage distribution', '../src/game/storageDistribution.ts'],
] as const) {
  const lines = arabicLines(read(path));
  ok(`no raw english identifier in ${name} face`, !lines.some((l) => /\(incomingReserved|أعلن true|false لمحله|return_blocked:/.test(l)));
  ok(`no code braces in ${name} face`, !lines.some((l) => /\{\}/.test(l)));
  ok(`no field-deletion jargon in ${name} face`, !lines.some((l) => /حذف الحقل|مفاتيح منشآت|شبكة المالك|شبكة المشتري/.test(l)));
}
ok('plain destination wording kept', /مكان الوصول/.test(read('../src/game/capacityLedger.ts')));
ok('plain buyer wording kept', /محل المشتري|مخزن المشتري/.test(read('../src/game/storageDistribution.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1196, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31196 ok ${pass}/${pass}`);
if (fail) process.exit(1);
