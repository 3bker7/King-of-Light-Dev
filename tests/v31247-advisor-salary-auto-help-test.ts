// V3.1247 — paid smart advisor: real monthly salary from treasury,
// auto-help with clear limits, player can stop it, no hidden spend.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
let s: any = { ...createFreshGameState(7), totalMonths: 3 }; // V3.1452: first month is free
const gold0 = s.gold;
s = gameReducer(s, { type: 'SET_ADVISOR_HELP', enabled: true } as never);
ok('enabled', s.advisorHelp?.enabled === true, JSON.stringify(s.advisorHelp));
ok('salary deducted openly', s.gold === gold0 - 5, `${gold0}->${s.gold}`);
const gold1 = s.gold;
s = gameReducer(s, { type: 'SET_ADVISOR_HELP', enabled: false } as never);
ok('stoppable no refund trick', s.advisorHelp?.enabled === false && s.gold === gold1);
let poor: any = { ...createFreshGameState(7), totalMonths: 3, gold: 2 };
poor = gameReducer(poor, { type: 'SET_ADVISOR_HELP', enabled: true } as never);
ok('cannot enable unpaid', poor.advisorHelp?.enabled !== true && poor.gold === 2);
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('salary declared', overlay.includes('مرتب المستشار 5 ذهب'));
ok('limits declared', overlay.includes('ينبّه ويجهّز، لا يصرف'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1247, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31247 ok ${pass}/${pass}`);
if (fail) process.exit(1);
