// V3.1261 — owner: «احذف زر الاحمر x ده بتاع البناء». The build
// banner X is deleted; cancel is a clear «إلغاء» text chip that
// does not cover the scene, hint no longer says press ✕.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const canvas = readFileSync('src/components/WorldCanvas.tsx', 'utf8');
const strings = readFileSync('src/game/strings.ts', 'utf8');
const banner = canvas.slice(canvas.indexOf('Active build banner'), canvas.indexOf('Compact solid parchment'));
ok('no X icon in build banner', !banner.includes('<X'));
ok('clear cancel text chip', banner.includes('>إلغاء<') || banner.includes('إلغاء\n'));
ok('cancel still wired', banner.includes('onCancelBuild'));
ok('hint has no ✕', !/activeHint:[^\n]*✕/.test(strings));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1261, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31261 ok ${pass}/${pass}`);
if (fail) process.exit(1);
