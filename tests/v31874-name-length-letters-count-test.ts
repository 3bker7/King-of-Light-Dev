// V3.1874 — the naming counters printed a bare ratio
// («3/40» kingdom, «3/32» ruler) while the sibling settings
// labels name the counted noun («حد 40 حرفاً»). Now both faces
// name letters via lettersCountAr, oblique dual after «من»
// («2 حرفان من 40 حرفًا», «3 حروف», «11 حرفًا»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as countNoun from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  MAX_KINGDOM_NAME_LENGTH, MAX_RULER_NAME_LENGTH,
} from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1874, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31874-name-length-letters-count-test.ts'"));

const letters = (countNoun as Record<string, unknown>).lettersCountAr as
  ((n: number) => string) | undefined;
const lettersObj = (countNoun as Record<string, unknown>)
  .lettersObjectCountAr as ((n: number) => string) | undefined;
ok('letters helper exists', typeof letters === 'function');
ok('letters object helper exists', typeof lettersObj === 'function');
if (letters && lettersObj) {
  ok('one named', letters(1) === '1 حرف', letters(1));
  ok('dual named', letters(2) === '2 حرفان', letters(2));
  ok('few named', letters(3) === '3 حروف', letters(3));
  ok('many named', letters(11) === '11 حرفًا', letters(11));
  ok('oblique dual after min', lettersObj(2) === '2 حرفين', lettersObj(2));
  ok('kingdom cap named',
    lettersObj(MAX_KINGDOM_NAME_LENGTH) === '40 حرفًا',
    lettersObj(MAX_KINGDOM_NAME_LENGTH));
  ok('ruler cap named',
    lettersObj(MAX_RULER_NAME_LENGTH) === '32 حرفًا',
    lettersObj(MAX_RULER_NAME_LENGTH));
  ok('counter line under 12 words',
    words(`اسم المملكة ${letters(2)} من ${lettersObj(40)}`) < 12);
  ok('settings line under 12 words',
    words(`اسم المملكة (حد ${letters(MAX_KINGDOM_NAME_LENGTH)})`) < 12);
}

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
ok('no bare kingdom ratio',
  !entry.includes('{kingdomName.length}/{MAX_KINGDOM_NAME_LENGTH}'));
ok('no bare ruler ratio',
  !entry.includes('{rulerName.length}/{MAX_RULER_NAME_LENGTH}'));
ok('counted kingdom counter',
  entry.includes('{lettersCountAr(kingdomName.length)} من ' +
    '{lettersObjectCountAr(MAX_KINGDOM_NAME_LENGTH)}'));
ok('counted ruler counter',
  entry.includes('{lettersCountAr(rulerName.length)} من ' +
    '{lettersObjectCountAr(MAX_RULER_NAME_LENGTH)}'));

const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('no fixed kingdom letters form',
  !modals.includes('حد {MAX_KINGDOM_NAME_LENGTH} حرفاً'));
ok('no fixed ruler letters form',
  !modals.includes('حد {MAX_RULER_NAME_LENGTH} حرفاً'));
ok('counted kingdom limit',
  modals.includes('حد {lettersCountAr(MAX_KINGDOM_NAME_LENGTH)}'));
ok('counted ruler limit',
  modals.includes('حد {lettersCountAr(MAX_RULER_NAME_LENGTH)}'));

const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
ok('no fixed shared kingdom form',
  !shared.includes('حد {MAX_KINGDOM_NAME_LENGTH} حرفاً'));
ok('no fixed shared ruler form',
  !shared.includes('حد {MAX_RULER_NAME_LENGTH} حرفاً'));
ok('counted shared kingdom limit',
  shared.includes('حد {lettersCountAr(MAX_KINGDOM_NAME_LENGTH)}'));
ok('counted shared ruler limit',
  shared.includes('حد {lettersCountAr(MAX_RULER_NAME_LENGTH)}'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
