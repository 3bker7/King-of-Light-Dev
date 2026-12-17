// V3.636: the Mizan real-wage median read raw job records — a
// child holder, a record whose theme no longer matches the slot,
// or a seat on a cube the player does not own moved the displayed
// median wage although no such wage is paid. The median must read
// registered seats in standing workplaces only (workerCounts law,
// V3.611/V3.629); a standing crew keeps its median.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeMizanGauges } from '../src/game/mizanGauges';
import type { GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.636', parseFloat(GAME_VERSION.slice(1)) >= 3.636, GAME_VERSION);

// farm table wage 10 floored to 12; grand_market wage 13.
type Seat = {
  theme: 'farm' | 'grand_market';
  recordTheme?: 'farm' | 'grand_market';
  second?: boolean;
  child?: boolean;
  foreign?: boolean;
};
function fixture(seats: Seat[]): GameState {
  const s = createFreshGameState();
  const empty = s.cubes.filter((c) => c.owner === 'player');
  const cubes = s.cubes.map((c) => {
    const i = empty.findIndex((e) => e.id === c.id);
    if (i < 0 || i >= seats.length) return c;
    const seat = seats[i];
    const base = seat.second
      ? { ...c, themeId: 'house' as const, secondThemeId: seat.theme, degraded: false }
      : { ...c, themeId: seat.theme, secondThemeId: null, degraded: false };
    return seat.foreign ? { ...base, owner: 'rival' as const } : base;
  });
  const citizens = s.citizens.map((c, i) =>
    i < seats.length
      ? {
          ...c,
          birthMonth: seats[i].child ? s.totalMonths - 10 : s.totalMonths - 30,
          jobCubeId: empty[i].id,
          jobSlot: (seats[i].second ? 1 : 0) as 0 | 1,
          jobThemeId: seats[i].recordTheme ?? seats[i].theme,
          employerId: null,
        }
      : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null }
  );
  return { ...s, cubes, citizens };
}

{
  const g = computeMizanGauges(fixture([
    { theme: 'farm', child: true },
    { theme: 'grand_market' },
  ]));
  ok('child record does not move median',
    g.nominalMedianWage === 13, `nominal=${g.nominalMedianWage}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'grand_market', recordTheme: 'farm' },
  ]));
  ok('repurposed-slot record: wage honestly absent',
    g.nominalMedianWage === null && g.realWageGold === null,
    `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'farm', foreign: true },
  ]));
  ok('foreign-cube record: wage honestly absent',
    g.nominalMedianWage === null && g.realWageGold === null,
    `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
}
{
  const g = computeMizanGauges(fixture([
    { theme: 'farm' },
    { theme: 'grand_market', second: true },
  ]));
  ok('standing crew incl. second slot keeps median 12.5',
    g.nominalMedianWage === 12.5 && g.realWageGold === 12.5,
    `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
}

console.log(fails ? `${fails} FAIL` : 'v3636 ok');
process.exit(fails ? 1 : 0);
