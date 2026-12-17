// V3.560: a degraded (stopped, unpaid upkeep) mosque still put a
// prayer need into the citizen's conversation snapshot, although
// prayer selection and the citizen-card drive (V3.558) already
// require a standing mosque — talk of a prayer that cannot happen.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { speakerSnapshotOf } from '../src/game/modelWiring';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.560', parseFloat(GAME_VERSION.slice(1)) >= 3.560, GAME_VERSION);

const base = createFreshGameState();
const speaker = base.citizens[0];
const listener = base.citizens[1] ?? base.citizens[0];
const cubes = (degraded: boolean) => base.cubes.map((c, i) => i === 0
  ? { ...c, owner: 'player' as const, themeId: 'mosque' as never, secondThemeId: undefined, degraded }
  : { ...c, themeId: undefined, secondThemeId: undefined });
const prayerNeed = (degraded: boolean) => speakerSnapshotOf(
  speaker as never, listener as never,
  { citizens: base.citizens, cubes: cubes(degraded) as never, totalMonths: base.totalMonths ?? 0, eternalRecord: [] } as never,
).needs.find((n: { key: string }) => n.key === 'prayer');

ok('degraded mosque adds no prayer need', prayerNeed(true) === undefined,
  JSON.stringify(prayerNeed(true)));
ok('standing mosque still adds prayer need', (prayerNeed(false)?.level ?? 0) > 0,
  JSON.stringify(prayerNeed(false)));

console.log(fails ? `${fails} FAIL` : 'v3560 ok');
process.exit(fails ? 1 : 0);
