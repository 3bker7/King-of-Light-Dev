// V3.1215 — entry blocker (Instinct live V3.1205, 4 attempts):
// the App+initializeGame chunks are ~2.4MB and their hashes change
// every deploy, so a slow connection re-downloads them past the 30s
// import race. The race declared failure, auto-retry reloaded into
// the newest chunks, and the spent budget stranded entry. Slow is
// not hung: past the slow mark we keep awaiting the SAME import and
// say so; only a real rejection fails entry.
import { readFileSync } from 'node:fs';
import { awaitBootImport } from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Slow import resolving AFTER the slow mark still enters.
// V3.2294: explicit hard cap past the resolve time —
// slow-but-alive enters, only a hung import rejects.
let slowCalls = 0;
const slow = await awaitBootImport(sleep(60).then(() => 'app'), 10, () => { slowCalls++; }, 500);
ok('slow import still resolves', slow === 'app');
ok('slow note fired once', slowCalls === 1, String(slowCalls));

// Fast import never shows the slow note.
let fastSlow = 0;
const fast = await awaitBootImport(Promise.resolve('app'), 50, () => { fastSlow++; });
ok('fast import resolves', fast === 'app');
ok('fast import no slow note', fastSlow === 0);

// A real rejection still fails entry (stale chunk path unchanged).
let rejected = false;
try { await awaitBootImport(Promise.reject(new Error('chunk')), 10); } catch { rejected = true; }
ok('rejected import still rejects', rejected);

// main.tsx must not race the import against a rejecting timeout.
const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
ok('main awaits boot import helper', /awaitBootImport\(/.test(main));
ok('no rejecting boot timeout race', !/Promise\.race\(\[\s*Promise\.all\(\[import/.test(main));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1215, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31215 ok ${pass}/${pass}`);
if (fail) process.exit(1);
