// V3.683: townsfolk fill preferred citizens with jobCubeId===null,
// so a registered holder in a degraded stopped workplace (bound as
// no worker body, V3.664) was also deprioritised as townsfolk and
// could vanish from the street while jobless citizens showed.
// Townsfolk candidacy reads working seats only (V3.611 law): anyone
// not actually working may show as townsfolk; working citizens keep
// their worker bodies.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as workerCounts from '../src/game/workerCounts';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.683', parseFloat(GAME_VERSION.slice(1)) >= 3.683, GAME_VERSION);

const isTownsfolk = (workerCounts as {
  isTownsfolkCandidate?: (
    citizen: { id: number; jobCubeId: number | null },
    workingIds: ReadonlySet<number>
  ) => boolean;
}).isTownsfolkCandidate;
ok('townsfolk candidate predicate exists', typeof isTownsfolk === 'function');

const working = new Set([1]);
ok('standing worker not townsfolk (worker body instead)',
  isTownsfolk?.({ id: 1, jobCubeId: 10 }, working) === false);
ok('degraded stopped holder is townsfolk candidate',
  isTownsfolk?.({ id: 2, jobCubeId: 11 }, working) === true);
ok('fake-record holder is townsfolk candidate',
  isTownsfolk?.({ id: 3, jobCubeId: 99 }, working) === true);
ok('jobless citizen still townsfolk candidate',
  isTownsfolk?.({ id: 4, jobCubeId: null }, working) === true);

const agents = readFileSync(
  new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('townsfolk fill reads predicate, not raw job record',
  !agents.includes('c.jobCubeId === null') &&
  (agents.match(/isTownsfolkCandidate\(c, this\.workingIds\)/g) ?? []).length >= 4);

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3683 townsfolk stopped worker visible: all ok');
