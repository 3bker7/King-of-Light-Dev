// V3.1214 — invite face in plain words: no verification jargon.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { inviteCodeVerificationRewardView } from '../src/game/inviteView';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.trim().split(/\s+/).length;

const view = inviteCodeVerificationRewardView({
  goals: undefined, nowMs: 1_000_000, ownPlayerId: 'abc123',
  signedIn: true, citizens: 10, treasurySilverTotal: 0, coinPriceSilver: 100,
});
const face = [view.titleAr, ...view.linesAr].join('\n');
ok('no verification jargon on invite face', !/تحقق/.test(face), face);
ok('plain not-confirmed kept', /مش مؤكد/.test(face), face);
ok('plain title kept', view.titleAr === 'الدعوة — كودك وجائزتك', view.titleAr);
ok('invite lines under 12 words', view.linesAr.every((l) => words(l) < 12), view.linesAr.join(' | '));

const openGoals = readFileSync(new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
ok('no verification jargon in open goals face', !/بلا تحقق/.test(openGoals));
const referral = readFileSync(new URL('../src/game/referral.ts', import.meta.url), 'utf8');
ok('no unverified jargon in referral face', !/غير متحققة/.test(referral));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1214, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31214 ok ${pass}/${pass}`);
if (fail) process.exit(1);
