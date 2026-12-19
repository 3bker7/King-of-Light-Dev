// V3.1087 — real satisfaction: no artificial floor of 1 when basics
// are absent, citizen card includes the same tax mood delta the
// kingdom mean uses, build hint under 12 words with no Escape.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenSatisfactionView, personalSatisfactionScore } from '../src/game/needs';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

const zero = personalSatisfactionScore({ foodScore: 0, waterScore: 0, housingScore: 0, entertainmentScore: 0, mood: -100, opinionOfKing: -100, taxMoodDelta: -5 });
ok('no basics means zero, no floor of 1', zero.personalScore === 0, `score=${zero.personalScore}`);
const starving = personalSatisfactionScore({ foodScore: 0, waterScore: 100, housingScore: 100, entertainmentScore: 100, mood: 100, opinionOfKing: 100 });
ok('happy memory cannot lift zero food above zero', starving.personalScore === 0, `score=${starving.personalScore}`);
const healthy = personalSatisfactionScore({ foodScore: 100, waterScore: 100, housingScore: 100, entertainmentScore: 100, mood: 0, opinionOfKing: 0 });
ok('healthy control stays high', healthy.personalScore >= 90, `score=${healthy.personalScore}`);

const s: any = createFreshGameState(42);
const citizen = { ...s.citizens[0], opinionOfKing: 0 };
const noTax = citizenSatisfactionView(citizen, { ...s, taxPolicy: { mode: 'none', percent: 0 } }, 0);
const taxed = citizenSatisfactionView(citizen, { ...s, taxPolicy: { mode: 'take', percent: 50 }, citizenWealth: 0 }, 0);
ok('card includes tax mood delta like kingdom mean', taxed.personalScore < noTax.personalScore, `noTax=${noTax.personalScore} taxed=${taxed.personalScore}`);

const hint = STRINGS.buildDock.activeHint('بيت');
ok('build hint under 12 words', hint.split(/\s+/).filter(Boolean).length < 12, hint);
ok('build hint has no Escape on player face', !/Escape/.test(hint), hint);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1087, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31087 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
