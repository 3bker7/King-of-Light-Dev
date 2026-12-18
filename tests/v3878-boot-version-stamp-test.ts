// V3.878 — Instinct live (twice, 2026-12-18): the entry-stall
// failure screen «تعثر فتح أبواب المملكة يا مولاي» carries no
// version number, so a stuck player (or tester) cannot tell which
// build failed. EntryExperience and the in-game stamp both show
// «إصدار {GAME_VERSION}» pinned bottom-left; BootFirstScreen — the
// very first screen, including its failed state — showed none.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const boot = readFileSync('src/components/BootFirstScreen.tsx', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');

check(/from '\.\.\/game\/updateGuard'/.test(boot),
  'boot screen reads the one version source');
check(boot.includes('إصدار {GAME_VERSION}'),
  'boot screen shows the version stamp');
check(/entry-build-stamp|boot-build-stamp/.test(boot),
  'boot stamp is a pinned corner stamp like entry');
check(/absolute bottom-2 left-2/.test(boot),
  'boot stamp pinned bottom-left, never over the card');
check(!/failed &&[^]*إصدار \{GAME_VERSION\}/.test(boot) ||
  boot.indexOf('إصدار {GAME_VERSION}') > boot.indexOf('LoadingRefreshButton'),
  'stamp not gated behind the failed state only');
// Controls: the other two stamps stay as they were.
check(entry.includes('إصدار {GAME_VERSION}'),
  'entry stamp unchanged');
check(/^V3\.\d+$/.test(GAME_VERSION), 'version shape sane', GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
