// V3.60 — owner: why is there no mosque, isn't it a ready building?
// Mosque stands ready at genesis like palace/shop/signal tower, old
// saves migrate safely (empty owned cube only, nothing evicted), and
// it publishes to visitors through the kingdom shape.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const { createInitialCubes } = await import('../src/game/gameState.ts');
const cubes = createInitialCubes(Date.now());
const mosque = cubes.filter((c: any) => c.themeId === 'mosque');
check('exactly one mosque at genesis', mosque.length === 1, `n=${mosque.length}`);
check('mosque owned beside palace', mosque.length === 1 && mosque[0].owner === 'player' &&
  Math.max(Math.abs(mosque[0].row - 10), Math.abs(mosque[0].col - 10)) <= 2);
check('genesis palace/shop/tower/houses intact',
  ['palace', 'diamond_shop', 'signal_tower'].every(t => cubes.some((c: any) => c.themeId === t)) &&
  cubes.filter((c: any) => c.themeId === 'house').length >= 1);
const save = readFileSync(new URL('../src/game/save.ts', import.meta.url), 'utf8');
check('old-save migration guarantees mosque', save.includes("themeId === 'mosque'") && save.includes('STARTING_MOSQUE'));
const shape = readFileSync(new URL('../src/net/worldMap.ts', import.meta.url), 'utf8');
check('mosque publishes in kingdom shape (theme cells)', shape.includes('cells') && !shape.includes("theme !== 'mosque'"));
check('version is V3.60 or later', /V3\.(6[0-9]|[7-9][0-9])/.test(readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
