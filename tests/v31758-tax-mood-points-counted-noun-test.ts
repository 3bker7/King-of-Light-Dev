// V3.1758 — tax mood point amounts printed a fixed counted noun
// («والمزاج -5 نقطة», «أثر مزاج -10 نقطة», «+5 نقطة» comfort);
// 3-10 take the plural and the dual amount is «نقطتين». Now via
// pointsObjectCountAr/pointsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { policyChain } from '../src/game/integrationAudit';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1758, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31758-tax-mood-points-counted-noun-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const decree = (mode: string, percent: number) => {
  const st = gameReducer(s, { type: 'SET_TAX_POLICY', mode, percent } as never);
  return st.decrees[st.decrees.length - 1]?.projectedAr ?? '';
};
ok('take 10 decree mood plural', decree('take', 10).endsWith('والمزاج -5 نقاط'), decree('take', 10));
ok('grant 10 decree mood plural', decree('grant', 10).endsWith('والمزاج +5 نقاط'), decree('grant', 10));
ok('take 5 decree mood plural', decree('take', 5).endsWith('والمزاج -3 نقاط'), decree('take', 5));
ok('grant 4 decree mood dual', decree('grant', 4).endsWith('والمزاج +2 نقطتين'), decree('grant', 4));
for (const p of [decree('take', 10), decree('grant', 4)]) {
  for (const line of p.split('\n')) {
    if (words(line) >= 12) ok('decree line under 12 words', false, line);
  }
}
ok('decree lines under 12 words', true);

// Observatory decision chain mood amount.
const chain = policyChain({ ...s, taxPolicy: { mode: 'take', percent: 20 }, arrears: 100 } as never);
ok('chain mood plural', chain.lineAr.includes('أثر مزاج -10 نقاط'), chain.lineAr);

// Source scan: no fixed «نقطة» after a variable on these faces.
for (const f of ['src/game/gameState.ts', 'src/game/hudDetails.ts', 'src/game/integrationAudit.ts']) {
  const src = readFileSync(f, 'utf8');
  const bad = src.split('\n').filter((l) =>
    /\$\{(moodDelta|taxMoodDelta|comfortBonus|arrearsPenalty|ARREARS_PENALTY_MAX)\} نقطة/.test(l));
  ok(`${f} no fixed mood point noun`, bad.length === 0, bad.join(' | '));
}

let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
