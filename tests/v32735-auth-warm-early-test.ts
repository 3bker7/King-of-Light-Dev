// V3.2736 — auth warm-up before App/init imports.
// Live V3.2733/V3.2734: auth settles ready 10/10 at
// 3.2-5.0s, false timeout closed, but the warm-up only
// started after both entry chunks settled, so the whole
// App+init download/parse sat serially before Auth even
// began loading. Move the existing fire-and-forget warm
// (and its boot-unit start) to right after the reception
// screen paints, before either import starts. The warm
// never subscribes onAuthStateChanged and never completes
// redirect; entry still owns retry/failure, guest entry
// stays independent, no cap/face/save/identity change.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const main = readFileSync('src/main.tsx', 'utf8');
const yieldAt = main.indexOf('await yieldToScreen();');
const warmAt = main.indexOf('warmFirebaseAuthServices()');
const appImportAt = main.indexOf("const appImport = import('./App.tsx');");
const initImportAt = main.indexOf("const initImport = import('./game/initializeGame');");
const importAwaitAt = main.indexOf('await awaitBootImport(');
// V3.2740 guard strengthening (test only): pin warm
// between the second reception paint and the app boot
// unit start, so it can drift neither before the
// reception screen has painted nor after App boot
// begins. No production change in this slice.
const firstPaintAt = main.indexOf('paintBoot();');
const secondPaintAt = main.indexOf('paintBoot();', firstPaintAt + 1);
const appStartAt = main.indexOf("recordBootUnitStart('app');");
ok('exactly one warm call', (main.match(/warmFirebaseAuthServices\(\)/g) ?? []).length === 1);
ok('warm after reception screen yield', yieldAt >= 0 && warmAt > yieldAt);
ok('warm after second reception paint', secondPaintAt >= 0 && warmAt > secondPaintAt);
ok('warm before app boot unit starts', appStartAt > warmAt);
ok('warm before App import starts', appImportAt > warmAt);
ok('warm before init import starts', initImportAt > warmAt);
ok('warm before import await', importAwaitAt > warmAt);
ok('warm not awaited', !main.includes('await warmFirebaseAuthServices'));
ok('auth boot timing starts once, before warm',
  (main.match(/recordBootUnitStart\('auth'\);/g) ?? []).length === 1
  && main.indexOf("recordBootUnitStart('auth');") < warmAt
  && main.indexOf("recordBootUnitStart('auth');") > yieldAt);
const gateAt = main.indexOf('if (isOnlineWorldEnabled()) {');
ok('online gate kept around warm', gateAt >= 0 && gateAt < warmAt && warmAt - gateAt < 700);
ok('imports still settle in one capped Promise.all',
  main.includes('Promise.all([appImport, initImport])'));
ok('version V3.2740', readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.2740'"));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32735 ok ${pass}/${pass}`);
if (fail) process.exit(1);
