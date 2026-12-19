// V3.1188 — auth errors on the player face: no technical plumbing.
// The API-key-referrer branch told the player about API/HTTP referrer
// restrictions and Google Cloud Console steps. Player gets a short
// plain line with the way out (play as guest), under 12 words.
import { playerAuthErrorAr } from '../src/net/worldAuth';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.replace(/\\n/g, ' ').split(/\s+/).filter(Boolean).length;

const msg = playerAuthErrorAr(new Error('auth/api-key-not-valid'), 'fallback');
ok('referrer error answered', msg.length > 0 && msg !== 'fallback', msg);
ok('no technical words', !/API|HTTP|referrer|Console|Cloud|https?:/i.test(msg), msg);
ok('under 12 words', words(msg) < 12, `${words(msg)} words: ${msg}`);
ok('keeps the way out', /ضيف/.test(msg), msg);

const other = playerAuthErrorAr(new Error('auth/wrong-password'), 'fallback');
ok('wrong password still plain', words(other) < 12 && !/auth\//.test(other), other);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1188, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31188 ok ${pass}/${pass}`);
if (fail) process.exit(1);
