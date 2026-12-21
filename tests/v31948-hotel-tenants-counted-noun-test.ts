// V3.1948 — Inspector hotel panel printed its tenant counter
// bare («المستأجرون هنا: 2») with no counted noun, while counted
// faces beside it follow countedNounAr (V3.1689). The counter
// now names مستأجر in the counted form. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { tenantsCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1948, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31948-hotel-tenants-counted-noun-test.ts'"));

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('tenant counter counted',
  src.includes("countedVerbAr(count, 'المستأجر', 'المستأجران', 'المستأجرون')} هنا: {tenantsCountAr(count)}"));
ok('no bare tenant counter left',
  !src.includes('المستأجرون هنا: {count}'));
ok('zero still said plainly',
  src.includes('مفيش مستأجرين ساكنين هنا دلوقتي — صفر.'));

ok('tenant forms 0/1/2/3/11',
  tenantsCountAr(0) === '0 مستأجر' &&
  tenantsCountAr(1) === '1 مستأجر' &&
  tenantsCountAr(2) === '2 مستأجران' &&
  tenantsCountAr(3) === '3 مستأجرين' &&
  tenantsCountAr(11) === '11 مستأجرًا',
  [0, 1, 2, 3, 11].map(tenantsCountAr).join(' / '));

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31948 OK ${pass}/${pass}` : `v31948 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
