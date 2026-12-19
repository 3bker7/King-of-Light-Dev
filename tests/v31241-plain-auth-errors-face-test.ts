// V3.1241 — plain auth errors: «بيانات الدخول/ملفات تعريف الارتباط/
// صيغة/تحقق» are technical words on the entry face. Say it plainly.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { playerAuthErrorAr } from '../src/net/worldAuth';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/net/worldAuth.ts', 'utf8');
ok('no login-data jargon', !/بيانات الدخول/.test(face));
ok('no cookies jargon', !/تعريف الارتباط/.test(face));
ok('no format jargon', !/صيغة البريد/.test(face));
const wrong = playerAuthErrorAr(new Error('auth/wrong-password'), 'x');
ok('wrong password plain', wrong.includes('البريد أو كلمة المرور غلط'), wrong);
const storage = playerAuthErrorAr(new Error('auth/web-storage-unsupported'), 'x');
ok('storage plain', storage.includes('اسمح بحفظ الدخول'), storage);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1241, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31241 ok ${pass}/${pass}`);
if (fail) process.exit(1);
