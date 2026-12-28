// V3.2786 — smoothness overlay plain for players (dev only).
// Every other smoothness surface shows ordinary players the
// plain band (سلس/متوسط/بطيء) and reserves the raw number
// for developer mode. The optional side overlay still drew
// the raw FPS number under its mini bars and «سرعة N» in its
// details for every player — technical wording on the
// player's face. General law: bars + plain band for players;
// the number only in developer mode.
import { readFileSync } from 'node:fs';
import { fpsBandLabel } from '../src/components/perf';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (l: string) =>
  l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version at least V3.2786',
  Number(GAME_VERSION.replace('V3.', '')) >= 2786, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32786-perf-overlay-plain-player-test.ts'"));

// Plain band stays truthful and short.
ok('band labels plain', fpsBandLabel(55) === 'سلس' &&
  fpsBandLabel(35) === 'متوسط' && fpsBandLabel(9) === 'بطيء');
ok('band labels under 12 words',
  [55, 35, 9, null].every((v) => words(fpsBandLabel(v as never)) < 12));

const perf = readFileSync('src/components/perf.tsx', 'utf8');
const chip = perf.slice(perf.indexOf('export function PerfOverlayChip'));
ok('overlay chip found', chip.length > 0);
ok('raw number under bars is developer-only',
  chip.indexOf('developerMode && (') >= 0 &&
  chip.indexOf('developerMode && (') <
    chip.indexOf("{typeof fps === 'number' ? fps : '…'}"));
ok('details number is developer-only',
  chip.includes("developerMode && typeof fps === 'number'") &&
  !chip.includes("typeof fps === 'number' ? `سرعة ${fps}"));
ok('player details keep plain band',
  chip.includes('fpsBandLabel(fps)'));
ok('technical pacing stays developer-only',
  chip.includes('developerMode && pacing'));
ok('overlay touch at least 44',
  chip.includes('min-w-11 min-h-11'));

// Neighbouring surfaces already obey the same law.
ok('settings section number developer-only',
  perf.includes("developerMode && typeof fps === 'number'\n            ? `${fps} · ${fpsBandLabel(fps)}`"));
ok('header chip number developer-only',
  perf.includes('developerMode && typeof fps === \'number\' ? fps : fpsBandLabel(fps)'));

// 60 ticks bounded; one-minute simulation runs separately.
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
