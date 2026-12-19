// V3.1205 — no proof/capacity/claim jargon in shipment refusals.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const all = read('../src/game/storageDistribution.ts');
const face = all.split('\n').filter(l => /[؀-ۿ]/.test(l) && /['`]/.test(l)).join('\n');

ok('no proof jargon', !/إثبات/.test(face));
ok('no capacity-check jargon', !/فحص السعة|تُدخل من/.test(face));
ok('no claim jargon', !/مطالبة تأمين/.test(face));
ok('plain delivery kept', /تأكيد تسليم/.test(all));
ok('plain return kept', /العودة تبدأ من إلغاء/.test(all));
ok('plain compensation kept', /تعويضك/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1205, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31205 ok ${pass}/${pass}`);
if (fail) process.exit(1);
