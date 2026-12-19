// V3.1197 — no default/network/local jargon on the player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

ok('no default-names jargon at entry', !/الافتراضية/.test(read('../src/components/EntryExperience.tsx')));
ok('ready names kept at entry', /الأسماء الجاهزة/.test(read('../src/components/EntryExperience.tsx')));
const identity = read('../src/game/kingdomIdentity.ts');
ok('no dependence-network jargon', !/شبكة اعتماد|شبكة الاعتماد/.test(identity));
ok('no local-knowledge jargon', !/محلية/.test(identity));
ok('no second-front jargon', !/واجهة ثانية/.test(identity));
ok('plain dependence wording kept', /الاعتماد على غيرك/.test(identity));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1197, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31197 ok ${pass}/${pass}`);
if (fail) process.exit(1);
