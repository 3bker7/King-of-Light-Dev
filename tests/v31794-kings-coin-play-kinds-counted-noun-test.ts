// V3.1794 — King's Coin play-today line printed a fixed plural
// for every action-kind count («1 أنواع أفعال», «2 أنواع أفعال»,
// «11 أنواع أفعال»), while 1 takes the singular, 2 the dual and
// 11-99 the accusative singular. Now via typesCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import {
  createKingsCoinState,
  kingsCoinLines,
  realDayKey,
} from '../src/game/kingsCoin';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1794, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31794-kings-coin-play-kinds-counted-noun-test.ts'"));

const NOW = 1_700_000_000_000;
const playLine = (kinds: number): string => {
  const coin = createKingsCoinState();
  coin.play = {
    dayKey: realDayKey(NOW),
    playedMs: 30 * 60000,
    kinds: Array.from({ length: kinds }, (_, i) => `kind-${i}`),
    lastTickRealMs: NOW,
  };
  const line = kingsCoinLines(coin, NOW)
    .find((l) => l.labelAr === 'لعب اليوم الحقيقي');
  return line?.valueAr ?? '';
};

ok('zero kinds singular', playLine(0).includes('0 نوع من الأفعال')
  && !playLine(0).includes('0 أنواع'), playLine(0));
ok('one kind singular', playLine(1).includes('1 نوع من الأفعال')
  && !playLine(1).includes('1 أنواع'), playLine(1));
ok('two kinds dual', playLine(2).includes('2 نوعان من الأفعال')
  && !playLine(2).includes('2 أنواع'), playLine(2));
ok('three kinds plural', playLine(3).includes('3 أنواع من الأفعال'),
  playLine(3));
ok('eleven kinds accusative', playLine(11).includes('11 نوعًا من الأفعال')
  && !playLine(11).includes('11 أنواع'), playLine(11));
ok('requirement line kept', playLine(2).includes('(يلزم 60 دقيقة و3 أنواع)'),
  playLine(2));

for (const line of playLine(2).split('\n')) {
  if (line.trim()) ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

const src = readFileSync('src/game/kingsCoin.ts', 'utf8');
ok('source counted', src.includes('typesCountAr(kindsToday)')
  && !src.includes('} أنواع أفعال'));

let state = createFreshGameState(NOW, NOW, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
