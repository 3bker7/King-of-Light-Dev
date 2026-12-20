// V3.1805 — housing queue waiting reasons printed the household
// size and house capacity bare («الأسرة (2؛ البيت يسع 5)»), while
// sibling faces name individualsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { individualsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getHousingQueue } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1805, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31805-housing-queue-household-counted-noun-test.ts'"));

ok('one individual singular', individualsCountAr(1) === '1 فرد', individualsCountAr(1));
ok('two individuals dual', individualsCountAr(2) === '2 فردان', individualsCountAr(2));
ok('three individuals plural', individualsCountAr(3) === '3 أفراد', individualsCountAr(3));
ok('five individuals plural', individualsCountAr(5) === '5 أفراد', individualsCountAr(5));
ok('eleven individuals singular accusative',
  individualsCountAr(11) === '11 فردًا', individualsCountAr(11));

const TM = 120;
const fresh = createFreshGameState(1805);
const template = fresh.citizens[0];
const houseCube = fresh.cubes.find((c) => c.owner === 'player' && c.themeId === 'house')!;

function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    cvFiled: true,
    cvFiledMonth: TM - 12,
    housingRequestMonth: TM - 1,
    marriedMonth: null,
    birthMonth: TM - 30,
    ...over,
  };
}

const reasons: string[] = [];

// Single applicant, no cubes supplied: fitting rule named.
{
  const queue = getHousingQueue([citizen({ id: 1, name: 'وحيد' })], TM);
  const item = queue[0];
  ok('single queued', !!item && item.householdSize === 1, JSON.stringify(queue));
  reasons.push(item?.waitingReasonAr ?? '');
  ok('single household named singular',
    !!item?.waitingReasonAr.includes('(1 فرد؛ البيت يسع 5 أفراد)'),
    item?.waitingReasonAr);
}

// Couple, no cubes supplied: dual household, plural capacity.
{
  const queue = getHousingQueue([
    citizen({ id: 1, name: 'الزوج', gender: 'm', spouseId: 2 }),
    citizen({ id: 2, name: 'الزوجة', gender: 'f', spouseId: 1 }),
  ], TM);
  const item = queue[0];
  ok('couple queued', !!item && item.householdSize === 2, JSON.stringify(queue));
  reasons.push(item?.waitingReasonAr ?? '');
  ok('couple household named dual',
    !!item?.waitingReasonAr.includes('(2 فردان؛ البيت يسع 5 أفراد)'),
    item?.waitingReasonAr);
}

// Family of three, cubes with no built house.
{
  const noHouses: Cube[] = fresh.cubes.map((c) => ({
    ...c,
    themeId: c.themeId === 'house' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
  }));
  const queue = getHousingQueue([
    citizen({ id: 1, name: 'الأب', gender: 'm', spouseId: 2 }),
    citizen({ id: 2, name: 'الأم', gender: 'f', spouseId: 1 }),
    citizen({
      id: 3, name: 'الابن', gender: 'm', birthMonth: TM - 5,
      parentIds: [1, 2], householdId: 9001,
      cvFiled: false, cvFiledMonth: null, housingRequestMonth: null,
    }),
  ], TM, noHouses);
  const item = queue[0];
  ok('family queued', !!item && item.householdSize === 3, JSON.stringify(queue));
  reasons.push(item?.waitingReasonAr ?? '');
  ok('family household named plural',
    !!item?.waitingReasonAr.includes('مفيش بيت مبني يكفي الأسرة (3 أفراد؛ البيت يسع 5 أفراد)'),
    item?.waitingReasonAr);
}

// Suitable free house, first in queue: office turn named.
{
  const queue = getHousingQueue(
    [citizen({ id: 1, name: 'وحيد' })], TM, fresh.cubes);
  const item = queue.find((q) => q.applicantId === 1);
  ok('suitable place queued', !!item, JSON.stringify(queue));
  reasons.push(item?.waitingReasonAr ?? '');
  ok('office turn household named',
    !!item?.waitingReasonAr.includes('مكان مناسب؛ التخصيص بدور المكتب (1 فرد)'),
    item?.waitingReasonAr);
  void houseCube;
}

const src = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('no bare household size', !src.includes('(${item.householdSize}'));
ok('no bare house capacity', !src.includes('البيت يسع ${HOUSE_CAPACITY}'));

for (const reason of reasons) {
  for (const part of reason.split('\n')) {
    ok('line under 12 words', words(part) < 12, part);
  }
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
