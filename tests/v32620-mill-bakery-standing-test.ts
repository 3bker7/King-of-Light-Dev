// V3.2620 — a full mill must not order a bakery that
// already stands. mill_storage_full was a static sentence
// («ابنِ مخبزاً») with a build remedy, shown even when a
// player bakery exists: staffed (carriers drain to it) or
// stopped (open it, do not rebuild it).
import { readFileSync } from 'node:fs';
import { getChainBuildingStatus, normalizeStore }
  from '../src/game/chains';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2621', num(GAME_VERSION) >= 2621,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32620-mill-bakery-standing-test.ts'"));

const cube = (id: number, themeId: string, extra: any = {}) => ({
  id, owner: 'player', themeId, degraded: false, ...extra,
}) as any;

function millStatus(cubes: any[], staffed: string[]) {
  const chains: any = {
    stores: { '1:0': normalizeStore({ flour: 600 } as any) },
    jobs: [], progress: {},
  };
  return getChainBuildingStatus(cubes, chains, {} as any,
    1, 0, new Set(staffed));
}

// No bakery: build order stays.
{
  const st = millStatus([cube(1, 'mill')], ['1:0']);
  ok('no bakery still orders building one',
    !!st && st.state === 'storage_full' &&
    (st.blockerAr ?? '').includes('ابنِ مخبزاً') &&
    st.remedies.some((r) =>
      r.action.type === 'arm_theme' &&
      (r.action as any).themeId === 'bakery'),
    JSON.stringify(st?.blockerAr));
}
// Staffed bakery standing: carriers drain to it, no build.
{
  const st = millStatus(
    [cube(1, 'mill'), cube(2, 'bakery')], ['1:0', '2:0']);
  ok('staffed bakery: no build order',
    !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
    (st.blockerAr ?? '').includes('المخبز القائم') &&
    !st.remedies.some((r) => r.action.type === 'arm_theme'),
    JSON.stringify(st?.blockerAr));
  ok('staffed bakery: remedy opens it',
    !!st && st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 2 &&
      (st.blockerAr ?? '').includes(r.labelAr)),
    JSON.stringify(st?.remedies));
}
// Stopped bakery standing: open it, never rebuild.
{
  const st = millStatus(
    [cube(1, 'mill'), cube(2, 'bakery')], ['1:0']);
  ok('stopped bakery: open it, no build order',
    !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
    (st.blockerAr ?? '').includes('افتحه') &&
    st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 2) &&
    !st.remedies.some((r) => r.action.type === 'arm_theme'),
    JSON.stringify(st?.blockerAr));
}
// Degraded bakery: same open-it truth.
{
  const st = millStatus(
    [cube(1, 'mill'), cube(2, 'bakery', { degraded: true })],
    ['1:0', '2:0']);
  ok('degraded bakery: open it, no build order',
    !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
    st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 2),
    JSON.stringify(st?.blockerAr));
}
// Bakery in second slot counts as standing.
{
  const st = millStatus(
    [cube(1, 'mill'),
     cube(3, 'house', { secondThemeId: 'bakery' })],
    ['1:0', '3:1']);
  ok('second-slot bakery counts',
    !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
    st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 3),
    JSON.stringify(st?.blockerAr));
}
// Foreign bakery is not ours: build order stays.
{
  const st = millStatus(
    [cube(1, 'mill'),
     cube(2, 'bakery', { owner: 'enemy' })],
    ['1:0', '2:0']);
  ok('foreign bakery does not count',
    !!st && (st.blockerAr ?? '').includes('ابنِ مخبزاً'),
    JSON.stringify(st?.blockerAr));
}
// Face lines stay under 12 words in every variant.
{
  const variants = [
    millStatus([cube(1, 'mill')], ['1:0']),
    millStatus([cube(1, 'mill'), cube(2, 'bakery')],
      ['1:0', '2:0']),
    millStatus([cube(1, 'mill'), cube(2, 'bakery')], ['1:0']),
  ];
  ok('mill lines under 12 words', variants.every((st) =>
    (st?.blockerAr ?? '').split('\n').every((line) =>
      line.split(/\s+/).filter(Boolean).length < 12)),
    JSON.stringify(variants.map((v) => v?.blockerAr)));
}

// Audit hardening V3.2621: staffed is not working (no
// water / full bread store / shop intermediary), so the
// sentence must not claim carriers drain to the bakery.
{
  const st = millStatus(
    [cube(1, 'mill'), cube(2, 'bakery')], ['1:0', '2:0']);
  ok('staffed bakery sentence claims no carrier drain',
    !!st && !(st.blockerAr ?? '').includes('الحمّالون') &&
    (st.blockerAr ?? '').includes('افتح المخبز القائم'),
    JSON.stringify(st?.blockerAr));
}
// Priority: a degraded bakery listed first must not hide
// a staffed one; unstaffed beats degraded too.
{
  const st = millStatus(
    [cube(1, 'mill'),
     cube(2, 'bakery', { degraded: true }),
     cube(3, 'bakery')], ['1:0', '3:0']);
  ok('staffed bakery beats earlier degraded',
    !!st && st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 3),
    JSON.stringify(st?.remedies));
  const st2 = millStatus(
    [cube(1, 'mill'),
     cube(2, 'bakery', { degraded: true }),
     cube(3, 'bakery')], ['1:0']);
  ok('unstaffed bakery beats degraded',
    !!st2 && st2.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 3) &&
    (st2.blockerAr ?? '').includes('بلا خبّاز'),
    JSON.stringify(st2?.blockerAr));
  const st3 = millStatus(
    [cube(1, 'mill'),
     cube(2, 'bakery', { degraded: true })], ['1:0']);
  ok('degraded bakery named degraded',
    !!st3 && (st3.blockerAr ?? '').includes('متدهور'),
    JSON.stringify(st3?.blockerAr));
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  JSON.stringify({ gold: sim.gold, pop: sim.population }));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
