// V3.1212 — away summary in plain words: no arrears/cap jargon.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { awaySummaryView } from '../src/game/absenceView';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const away = read('../src/components/AwayReport.tsx');

const view = awaySummaryView({
  elapsedSeconds: 3600,
  wasCapped: true,
  absence: { goldDelta: 0, silverDelta: 0, arrearsDeltaSilver: 250, reputationDelta: 0, shieldedDefections: 0 },
} as never);
const joined = view.linesAr.join(' | ');
ok('no arrears jargon in summary', !/متأخرات/.test(joined), joined);
ok('plain unpaid wages kept', /رواتب متجمعة لسه ما اتدفعتش زادت/.test(joined), joined);
ok('no cap jargon in summary', !/المعلن/.test(joined), joined);
ok('plain capped line kept', /اتحسبت أول مدة بس من غيابك الطويل/.test(joined), joined);
ok('every summary line under 12 words', view.linesAr.every((l) => l.split(/\s+/).length < 12), joined);
ok('no arrears jargon in legacy away rows', !/متأخرات/.test(away));
ok('plain legacy unpaid wages kept', /رواتب متجمعة لسه ما اتدفعتش/.test(away));
ok('no month-boundary jargon in legacy row', !/رواتب حدود الشهور/.test(away));
ok('plain legacy payroll kept', /رواتب اتدفعت وانت غايب/.test(away));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1212, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31212 ok ${pass}/${pass}`);
if (fail) process.exit(1);
