// V3.1213 — entry away line in plain words: no settlement jargon.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const words = (s: string) => s.trim().split(/\s+/).length;

ok('no settlement jargon one day', !/اتسوّت/.test(STRINGS.entry.awayDays(1)), STRINGS.entry.awayDays(1));
ok('no settlement jargon many days', !/اتسوّت/.test(STRINGS.entry.awayDays(5)), STRINGS.entry.awayDays(5));
ok('plain counted on return kept', /غيبتك اتحسبت/.test(STRINGS.entry.awayDays(5)) && /لما رجعت/.test(STRINGS.entry.awayDays(5)), STRINGS.entry.awayDays(5));
ok('away days under 12 words', words(STRINGS.entry.awayDays(5)) < 12, STRINGS.entry.awayDays(5));
ok('no settlement jargon subtitle', !/اتسوّت/.test(STRINGS.modals.awaySubtitle('يوم')), STRINGS.modals.awaySubtitle('يوم'));
ok('plain subtitle kept', /مملكتك اتحسبت لما رجعت/.test(STRINGS.modals.awaySubtitle('يوم')), STRINGS.modals.awaySubtitle('يوم'));
ok('subtitle under 12 words', words(STRINGS.modals.awaySubtitle('يوم')) < 12, STRINGS.modals.awaySubtitle('يوم'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1213, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31213 ok ${pass}/${pass}`);
if (fail) process.exit(1);
