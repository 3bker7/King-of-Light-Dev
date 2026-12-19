// V3.1151 — absence gate face was a technical wall (owner: away means
// a summary of what happened, not a study of how the game works).
import { readFileSync } from 'node:fs';
import { absenceLimitsAr, resolveAbsenceWindow } from '../src/game/absenceClock';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const banned = ['مؤكد', 'تسوية', 'تنازل', 'إثبات', 'محاكاة', 'درع', 'انشقاق'];
const plain = (n: string, s: string) => {
  const lines = s.split('\n');
  ok(`${n} lines<=11w`, lines.every((l) => l.split(/\s+/).filter(Boolean).length <= 11), s);
  ok(`${n} no technical`, !banned.some((b) => s.includes(b)), s);
};
const now = 1_800_000_000_000;
const sample = { serverNowMs: now } as never;
plain('limits', absenceLimitsAr());
plain('forfeit-online', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, deviceNowMs: now, trustedSample: sample, forfeitedPendingAnchor: true }).declarationAr);
plain('forfeit-offline', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, deviceNowMs: now, forfeitedPendingAnchor: true }).declarationAr);
plain('no-anchor', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, deviceNowMs: now, trustedSample: sample }).declarationAr);
plain('disconnected', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, trustedSavedAtMs: now - 86400000, deviceNowMs: now }).declarationAr);
plain('backward', resolveAbsenceWindow({ lastSavedAtMs: now, trustedSavedAtMs: now + 86400000, deviceNowMs: now, trustedSample: sample }).declarationAr);
plain('skew', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, trustedSavedAtMs: now - 86400000, deviceNowMs: now + 7200000, trustedSample: sample }).declarationAr);
plain('trusted', resolveAbsenceWindow({ lastSavedAtMs: now - 86400000, trustedSavedAtMs: now - 86400000, deviceNowMs: now, trustedSample: sample }).declarationAr);
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok('gate title plain', app.includes('غيبتك لسه ما اتحسبتش') && !app.includes('التحقق من زمن الغيبة'));
ok('gate footnote plain', !app.includes('وقت مؤكد من بره') && !app.includes('تنازل نهائي'));
ok('forfeit face plain', !app.includes('نقطة الوقت المؤكد') && !app.includes('فلم يُسجَّل التنازل'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1151, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31151 ok ${pass}/${pass}`);
if (fail) process.exit(1);
