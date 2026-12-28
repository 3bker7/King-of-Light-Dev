// V3.2821 — backup-failure auth error was 14 words, over the
// owner text law (full detail under 12 words). Every literal
// setAuthError face in App stays under 12 words per line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2821',
  Number(GAME_VERSION.replace('V3.', '')) >= 2821, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32821-auth-error-text-law-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
const faces = [...app.matchAll(/setAuthError\('([^']+)'\)/g)]
  .map((m) => m[1]);
ok('auth error faces found', faces.length >= 5, String(faces.length));
for (const face of faces) {
  for (const line of face.split('\\n')) {
    ok(`under 12 words: ${line.slice(0, 24)}`,
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}
ok('backup failure still named plainly',
  faces.some((f) => f.includes('نسخة احتياطية')));
ok('kingdom unchanged still promised',
  faces.some((f) => f.includes('لم تتغير') || f.includes('لم نغيّر')));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
