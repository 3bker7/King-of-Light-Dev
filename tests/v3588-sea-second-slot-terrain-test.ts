// V3.588: a sea built in a cube's second slot was not read as
// water by the terrain sync — the cell rendered as owned land,
// while the sea objective (V3.573) and visit land (V3.575)
// already read both slots.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { isSeaCube } from '../src/game/bridges';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.588', parseFloat(GAME_VERSION.slice(1)) >= 3.588, GAME_VERSION);

ok('second-slot sea is water', isSeaCube({ themeId: null, secondThemeId: 'sea', naturalFeature: null } as never));
ok('second-slot sea beside building is water', isSeaCube({ themeId: 'bakery', secondThemeId: 'sea', naturalFeature: null } as never));
// Controls: first slot, natural sea, dry land unchanged.
ok('first-slot sea still water', isSeaCube({ themeId: 'sea', secondThemeId: null, naturalFeature: null } as never));
ok('natural sea still water', isSeaCube({ themeId: null, secondThemeId: null, naturalFeature: 'sea' } as never));
ok('dry land not water', !isSeaCube({ themeId: 'bakery', secondThemeId: null, naturalFeature: null } as never));
ok('missing cube not water', !isSeaCube(undefined));

// The terrain sync must use the shared reading, not first-slot only.
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok('terrain sync reads both slots', !/c\.themeId === 'sea'/.test(engine) && !/c\.themeId !== 'sea'/.test(engine));

console.log(fails ? `${fails} FAIL` : 'v3588 ok');
process.exit(fails ? 1 : 0);
