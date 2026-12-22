// V3.1118 — entry door line said banned «باب الدخول» and the
// stumble line dropped the honest percent.
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const base = { doneUnits: 13, totalUnits: 14, failedUnits: 1, timedOutUnits: 0, pendingUnits: 0, percent: 92, essentialReady: true, playerLevel: 3, signedIn: true, cloudGate: 'failed' as const, authResolved: true, storySkipped: true };
const stumble = entryLoadingStoryStartView(base).linesAr.join(' · ');
ok('no banned door wording', !stumble.includes('باب الدخول'), stumble);
ok('stumble keeps honest percent', stumble.includes('92%'), stumble);
ok('stumble says can enter now', stumble.includes('تقدر تدخل دلوقتي'), stumble);
ok('stumble never claims kingdom ready', !stumble.includes('مملكتك جاهزة'), stumble);
const loading = entryLoadingStoryStartView({ ...base, failedUnits: 0, pendingUnits: 1, percent: 85, cloudGate: 'pending' as const }).linesAr.join(' · ');
ok('loading door plain with percent', !loading.includes('باب الدخول') && loading.includes('85%'), loading);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1118, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31118 ok ${pass}/${pass}`);
if (fail) process.exit(1);
