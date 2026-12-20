// V3.1764 — advisor unburied-grave faces printed a fixed
// counted noun for every count above ten («100 قبرًا»,
// «103 قبرًا»); compound counts follow their last two digits
// (100 قبر, 103 قبور, 111 قبرًا). Now via gravesCountAr, and
// the cemetery building card shares it. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
import { gravesCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1764, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31764-unburied-graves-counted-noun-test.ts'"));

ok('graves wording 100 قبر', gravesCountAr(100) === '100 قبر', gravesCountAr(100));
ok('graves wording 103 قبور', gravesCountAr(103) === '103 قبور', gravesCountAr(103));
ok('graves wording 111 قبرًا', gravesCountAr(111) === '111 قبرًا', gravesCountAr(111));

// Monthly advisor line, behaviorally, per unburied count.
for (const [n, want] of [
  [100, '100 قبر بلا دفن'],
  [103, '103 قبور بلا دفن'],
  [111, '111 قبرًا بلا دفن'],
] as Array<[number, string]>) {
  const state: any = createFreshGameState(1_700_000_000_000, 4242);
  state.cemetery.graves = Array.from({ length: n }, () => ({ cubeId: null }));
  const line = advisorBriefing(state).lines
    .find((l) => l.textAr.includes('بلا دفن'));
  ok(`advisor unburied wording ${want}`,
    !!line && line.textAr.includes(want), line?.textAr);
  ok(`advisor unburied line under 12 words ${want}`,
    !!line && line.textAr.split('\n').every((l) => words(l) < 12),
    line?.textAr);
}

// Source scan: no fixed grave counted noun on these faces.
for (const f of ['src/game/advisor.ts', 'src/components/BuildingInfoCard.tsx']) {
  const src = readFileSync(f, 'utf8');
  const bad = src.split('\n').filter((l) =>
    /\$\{[^}]+\} قبر[اًا]/.test(l) || /\{info\.graves\} قبر/.test(l));
  ok(`${f} no fixed grave counted noun`, bad.length === 0, bad.join(' | '));
}

let t: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
