// V3.1200 — no raw code words in storage refusal reasons.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const storage = read('../src/game/storageDistribution.ts');

ok('no raw field names in refusal', !/ownerShopIds|storageLinks/.test(storage.split('\n').filter(l => /Ar|rejected/.test(l)).join('\n')));
ok('no undeclared-carrier jargon', !/حامل الشحنة غير معلن/.test(storage));
ok('no undeclared-return jargon', !/وجهة العودة غير معلنة/.test(storage));
ok('no invalid-request jargon', !/طلب قبول غير صالح|طلب استخدام تخزين غير صالح/.test(storage));
ok('plain refusal wording kept', /قائمة محلات صاحب المخزن مش معروفة/.test(storage));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1200, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31200 ok ${pass}/${pass}`);
if (fail) process.exit(1);
