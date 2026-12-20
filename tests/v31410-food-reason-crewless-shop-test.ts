// V3.1410 — the satisfaction food reason conflated a crewless
// food point with a maintenance-stopped one: operatingCube
// returns both as `stopped`, so a shop with no worker was
// advised «محل الأكل موجود بس واقف ومش شغال — صلّحه وشغّل
// عماله، أو ابنِ محل أكل أو مخبز جديد» — repair words for a
// shop with nothing to repair, and build-another advice the
// advisor itself rejects (V3.1309 names the crewless shop,
// V3.1408 degraded words open the stopped one). The reason now
// names crewless vs maintenance-stopped honestly and routes to
// that same place, degraded first either order, either half.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1410, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31410-food-reason-crewless-shop-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Food shortage, no citizens: nobody staffs anything, so a
// standing shop/bakery is crewless unless degraded.
const view = (points: Array<{
  theme: string; degraded?: boolean; second?: boolean;
}>) => {
  const cubes = base.cubes.map((c: any, i: number) => {
    const p = points[i];
    return {
      ...c, owner: 'player', degraded: !!p?.degraded,
      themeId: p && !p.second ? p.theme : null,
      secondThemeId: p?.second ? p.theme : null,
    };
  });
  const reasons = satisfactionReasons({
    ...base, cubes, citizens: [], hungerFlag: true,
    needs: { ...base.needs, food: 40 },
  });
  return {
    food: reasons.find((r: any) => r.id === 'food'),
    hunger: reasons.find((r: any) => r.id === 'hunger'),
    ids: cubes.map((c: any) => c.id),
  };
};

const crewless = view([{ theme: 'shop' }]);
ok('crewless shop advice names no worker',
  (crewless.food?.adviceAr ?? '').includes('المحل بلا عامل'),
  crewless.food?.adviceAr ?? '');
ok('crewless shop advice has no repair words',
  !(crewless.food?.adviceAr ?? '').includes('صلّحه') &&
    !(crewless.food?.adviceAr ?? '').includes('واقف'),
  crewless.food?.adviceAr ?? '');
ok('crewless shop advice does not say build another',
  !(crewless.food?.adviceAr ?? '').includes('ابنِ'),
  crewless.food?.adviceAr ?? '');
ok('crewless shop fix opens that shop',
  crewless.food?.fix?.kind === 'cube' &&
    crewless.food?.fix?.cubeId === crewless.ids[0],
  JSON.stringify(crewless.food?.fix));
ok('hunger reason shares the crewless truth',
  crewless.hunger?.adviceAr === crewless.food?.adviceAr &&
    JSON.stringify(crewless.hunger?.fix) ===
      JSON.stringify(crewless.food?.fix),
  crewless.hunger?.adviceAr ?? '');

const stopped = view([{ theme: 'shop', degraded: true }]);
ok('stopped shop advice names maintenance',
  (stopped.food?.adviceAr ?? '').includes('المحل واقف صيانة'),
  stopped.food?.adviceAr ?? '');
ok('stopped shop fix opens that shop',
  stopped.food?.fix?.kind === 'cube' &&
    stopped.food?.fix?.cubeId === stopped.ids[0],
  JSON.stringify(stopped.food?.fix));

// Degraded words open the stopped one, either order (V3.1408).
for (const [name, points, want] of [
  ['crewless first', [{ theme: 'shop' }, { theme: 'shop', degraded: true }], 1],
  ['stopped first', [{ theme: 'shop', degraded: true }, { theme: 'shop' }], 0],
] as const) {
  const v = view([...points]);
  ok(`${name}: maintenance named`,
    (v.food?.adviceAr ?? '').includes('واقف صيانة'),
    v.food?.adviceAr ?? '');
  ok(`${name}: fix opens the stopped shop`,
    v.food?.fix?.kind === 'cube' && v.food?.fix?.cubeId === v.ids[want],
    JSON.stringify(v.food?.fix));
}

const bakery = view([{ theme: 'bakery', second: true }]);
ok('crewless second-slot bakery named by its own name',
  (bakery.food?.adviceAr ?? '').includes('المخبز بلا عامل'),
  bakery.food?.adviceAr ?? '');
ok('crewless bakery fix opens that cube',
  bakery.food?.fix?.kind === 'cube' &&
    bakery.food?.fix?.cubeId === bakery.ids[0],
  JSON.stringify(bakery.food?.fix));

const absent = view([]);
ok('no food point keeps build advice',
  (absent.food?.adviceAr ?? '').includes('ابنِ محل أكل أو مخبز'),
  absent.food?.adviceAr ?? '');
ok('no food point fix is build shop',
  absent.food?.fix?.kind === 'build' && absent.food?.fix?.themeId === 'shop',
  JSON.stringify(absent.food?.fix));

for (const line of [crewless.food?.adviceAr ?? '',
  stopped.food?.adviceAr ?? '', bakery.food?.adviceAr ?? '',
  absent.food?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part}`,
      part.trim().split(/\s+/).filter(Boolean).length < 12, part);
  }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
