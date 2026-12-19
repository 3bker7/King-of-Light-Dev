// V3.1206 — no check/verify/data/system jargon on entry face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const files = [
  '../src/components/entryCloudGate.ts',
  '../src/game/entryScreen.ts',
  '../src/components/Modals.tsx',
  '../src/components/DevNewsPanel.tsx',
  '../src/components/TopBar.tsx',
  '../src/game/systemNotices.ts',
  '../src/game/level2Grant.ts',
];
const all = files.map(read).join('\n');
const face = all.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(l => /[؀-ۿ]/.test(l) && !/^\s*\/\//.test(l)).join('\n');

ok('no check jargon', !/فحص|بنفحص|نفحص/.test(face));
ok('no verify jargon', !/التحقق|آخر تحقق/.test(face));
ok('no data-editor jargon', !/<span>تغيير البيانات<\/span>/.test(face));
ok('no system-news jargon', !/تحديثات النظام/.test(face));
ok('no system-pending jargon', !/نظام قيد الإعداد/.test(face));
ok('plain save look kept', /بنشوف حفظ حسابك/.test(all));
ok('plain names kept', /تغيير الأسماء/.test(all));
ok('plain news kept', /تحديثات المملكة/.test(all));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1206, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31206 ok ${pass}/${pass}`);
if (fail) process.exit(1);
