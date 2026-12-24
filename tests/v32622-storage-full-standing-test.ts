// V3.2622 — storage-full siblings of V3.2620/21: a full
// wheat farm / cotton / flax / weaver / clothing factory /
// tannery / shoe workshop must not order building the
// destination that already stands. Staffed destination is
// opened, unstaffed/degraded named honestly, no carrier
// claim (staffed is not working). No destination or a
// foreign one keeps the build order.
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
ok('version at least V3.2622', num(GAME_VERSION) >= 2622,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32622-storage-full-standing-test.ts'"));

const cube = (id: number, themeId: string, extra: any = {}) => ({
  id, owner: 'player', themeId, degraded: false, ...extra,
}) as any;

const CASES: Array<[string, string, string]> = [
  // source theme, output resource, destination theme
  ['wheat_farm', 'wheat', 'mill'],
  ['cotton_farm', 'cotton', 'weaver'],
  ['flax_farm', 'flax', 'weaver'],
  ['weaver', 'cloth', 'clothing_factory'],
  ['clothing_factory', 'clothes', 'clothing_shop'],
  ['tannery', 'leather', 'shoe_workshop'],
  ['shoe_workshop', 'shoes', 'clothing_shop'],
];

function status(src: string, out: string, cubes: any[],
  staffed: string[]) {
  const chains: any = {
    stores: { '1:0': normalizeStore({ [out]: 600 } as any) },
    jobs: [], progress: {},
  };
  return getChainBuildingStatus(cubes, chains, {} as any,
    1, 0, new Set(staffed));
}

for (const [src, out, dest] of CASES) {
  // No destination: build order stays.
  {
    const st = status(src, out, [cube(1, src)], ['1:0']);
    ok(`${src}: no destination still orders building`,
      !!st && st.state === 'storage_full' &&
      (st.blockerAr ?? '').includes('ابنِ') &&
      st.remedies.some((r) => r.action.type === 'arm_theme' &&
        (r.action as any).themeId === dest),
      JSON.stringify(st?.blockerAr));
  }
  // Staffed destination standing: open it, no build, no
  // carrier-drain claim.
  {
    const st = status(src, out,
      [cube(1, src), cube(2, dest)], ['1:0', '2:0']);
    ok(`${src}: staffed destination opened, no build`,
      !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
      !(st.blockerAr ?? '').includes('الحمّالون') &&
      st.remedies.some((r) =>
        r.action.type === 'focus_cube' &&
        (r.action as any).cubeId === 2 &&
        (st.blockerAr ?? '').includes(r.labelAr)) &&
      !st.remedies.some((r) => r.action.type === 'arm_theme'),
      JSON.stringify(st?.blockerAr));
  }
  // Unstaffed destination: named, opened, never rebuilt.
  {
    const st = status(src, out,
      [cube(1, src), cube(2, dest)], ['1:0']);
    ok(`${src}: unstaffed destination opened, no build`,
      !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
      (st.blockerAr ?? '').includes('افتح') &&
      st.remedies.some((r) =>
        r.action.type === 'focus_cube' &&
        (r.action as any).cubeId === 2) &&
      !st.remedies.some((r) => r.action.type === 'arm_theme'),
      JSON.stringify(st?.blockerAr));
  }
  // Degraded destination: named degraded.
  {
    const st = status(src, out,
      [cube(1, src), cube(2, dest, { degraded: true })],
      ['1:0', '2:0']);
    ok(`${src}: degraded destination named`,
      !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
      (st.blockerAr ?? '').includes('متدهور') &&
      st.remedies.some((r) =>
        r.action.type === 'focus_cube' &&
        (r.action as any).cubeId === 2),
      JSON.stringify(st?.blockerAr));
  }
  // Foreign destination does not count.
  {
    const st = status(src, out,
      [cube(1, src), cube(2, dest, { owner: 'enemy' })],
      ['1:0', '2:0']);
    ok(`${src}: foreign destination does not count`,
      !!st && (st.blockerAr ?? '').includes('ابنِ'),
      JSON.stringify(st?.blockerAr));
  }
  // Priority: staffed beats earlier degraded; unstaffed
  // beats degraded.
  {
    const st = status(src, out,
      [cube(1, src), cube(2, dest, { degraded: true }),
       cube(3, dest)], ['1:0', '3:0']);
    ok(`${src}: staffed beats earlier degraded`,
      !!st && st.remedies.some((r) =>
        r.action.type === 'focus_cube' &&
        (r.action as any).cubeId === 3),
      JSON.stringify(st?.remedies));
    const st2 = status(src, out,
      [cube(1, src), cube(2, dest, { degraded: true }),
       cube(3, dest)], ['1:0']);
    ok(`${src}: unstaffed beats degraded`,
      !!st2 && st2.remedies.some((r) =>
        r.action.type === 'focus_cube' &&
        (r.action as any).cubeId === 3),
      JSON.stringify(st2?.remedies));
  }
  // Face lines under 12 words in every variant.
  {
    const variants = [
      status(src, out, [cube(1, src)], ['1:0']),
      status(src, out, [cube(1, src), cube(2, dest)],
        ['1:0', '2:0']),
      status(src, out, [cube(1, src), cube(2, dest)], ['1:0']),
      status(src, out,
        [cube(1, src), cube(2, dest, { degraded: true })],
        ['1:0']),
    ];
    ok(`${src}: lines under 12 words`, variants.every((st) =>
      (st?.blockerAr ?? '').split('\n').every((line) =>
        line.split(/\s+/).filter(Boolean).length < 12)),
      JSON.stringify(variants.map((v) => v?.blockerAr)));
  }
}

// Second-slot destination counts as standing.
{
  const st = status('wheat_farm', 'wheat',
    [cube(1, 'wheat_farm'),
     cube(3, 'house', { secondThemeId: 'mill' })],
    ['1:0', '3:1']);
  ok('second-slot mill counts',
    !!st && !(st.blockerAr ?? '').includes('ابنِ') &&
    st.remedies.some((r) =>
      r.action.type === 'focus_cube' &&
      (r.action as any).cubeId === 3),
    JSON.stringify(st?.blockerAr));
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  JSON.stringify({ gold: sim.gold, pop: sim.population }));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
