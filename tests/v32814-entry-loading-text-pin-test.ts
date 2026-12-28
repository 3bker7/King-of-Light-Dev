// V3.2814 — entry-landscape pinned old loading text
// «جارٍ تجهيز المملكة…»; current face is «مملكتك تستيقظ
// لاستقبالك…». Heal pin to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2814',
  Number(GAME_VERSION.replace('V3.', '')) >= 2814, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32814-entry-loading-text-pin-test.ts'"));
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok('current loading face present', entry.includes('مملكتك تستيقظ لاستقبالك…'));
const t = readFileSync('tests/entry-landscape-test.ts', 'utf8');
ok('pin healed to current face',
  t.includes('مملكتك تستيقظ لاستقبالك…') && !t.includes('جارٍ تجهيز المملكة…'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
