// V3.1101 — bourse entity label never leaks a raw key.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const e = readFileSync(new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
ok('no raw entity fallback', !/entityAr\[e\.id\] \?\? e\.id/.test(e));
ok('unknown account declared', /entityAr\[e\.id\] \?\? 'حساب غير معروف'/.test(e));
ok('known entities Arabic', /treasury: 'الخزينة'/.test(e) && /palace: 'القصر'/.test(e) && /bank: 'البنك'/.test(e));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1101, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31101 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
