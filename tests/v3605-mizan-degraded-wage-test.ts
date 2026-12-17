// V3.605: the Mizan real-wage gauge counted a worker seated in a
// degraded (maintenance-stopped) building in the median wage —
// staffing excludes degraded buildings, so that worker is paid no
// wage at all, yet his table wage moved the «الأجر الحقيقي» number
// the bourse panel shows. The median must read standing workplaces
// only; a standing crew keeps its median.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeMizanGauges } from '../src/game/mizanGauges';
import type { GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.605', parseFloat(GAME_VERSION.slice(1)) >= 3.605, GAME_VERSION);

// farm table wage 10 floored to 12; grand_market wage 13.
function fixture(
  seats: Array<{ theme: 'farm' | 'grand_market'; degraded: boolean; second?: boolean }>
): GameState {
  const s = createFreshGameState();
  const empty = s.cubes.filter((c) => c.owner === 'player');
  const cubes = s.cubes.map((c) => {
    const i = empty.findIndex((e) => e.id === c.id);
    if (i < 0 || i >= seats.length) return c;
    const seat = seats[i];
    return seat.second
      ? { ...c, themeId: 'house' as const, secondThemeId: seat.theme, degraded: seat.degraded }
      : { ...c, themeId: seat.theme, secondThemeId: null, degraded: seat.degraded };
  });
  const citizens = s.citizens.map((c, i) =>
    i < seats.length
      ? {
          ...c,
          jobCubeId: empty[i].id,
          jobSlot: (seats[i].second ? 1 : 0) as 0 | 1,
          jobThemeId: seats[i].theme,
        }
      : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null }
  );
  return { ...s, cubes, citizens };
}

{
  const g = computeMizanGauges(fixture([
    { theme: 'farm', degraded: true },
    { theme: 'grand_market', degraded: false },
  ]));
  ok('stopped farm worker does not move median',
    g.nominalMedianWage === 13, `nominal=${g.nominalMedianWage}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'grand_market', degraded: true, second: true },
    { theme: 'farm', degraded: false },
  ]));
  ok('second-slot stopped worker does not move median',
    g.nominalMedianWage === 12, `nominal=${g.nominalMedianWage}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'farm', degraded: true },
  ]));
  ok('only stopped worker: wage honestly absent',
    g.nominalMedianWage === null && g.realWageGold === null,
    `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'farm', degraded: false },
    { theme: 'grand_market', degraded: false },
  ]));
  ok('standing crew keeps median 12.5',
    g.nominalMedianWage === 12.5 && g.realWageGold === 12.5,
    `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
}

console.log(fails ? `${fails} FAIL` : 'v3605 ok');
process.exit(fails ? 1 : 0);
