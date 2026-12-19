// V3.1199 — no matching/audit jargon on the player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

ok('no matching jargon in ledger', !/المطابقة:/.test(read('../src/game/goldLedgerView.ts')));
ok('plain ledger wording kept', /الحساب مظبوط: الباقي هو الرصيد/.test(read('../src/game/goldLedgerView.ts')));
ok('no matching jargon in labor office', !/المطابقة شغالة/.test(read('../src/game/laborOffice.ts')));
ok('no check jargon in materials', !/الفحص بيتكرر/.test(read('../src/game/materialRequirements.ts')));
ok('no language-check jargon', !/لم يجتز فحص اللغة/.test(read('../src/game/conversations.ts')));
ok('no cancel-at-check jargon', !/هيتلغي عند الفحص/.test(read('../src/game/citizenInvestmentView.ts')));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1199, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31199 ok ${pass}/${pass}`);
if (fail) process.exit(1);
