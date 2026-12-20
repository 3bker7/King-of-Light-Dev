// V3.1411 — the satisfaction water reason, when the only well
// is maintenance-stopped, advised «صلّح البئر الواقف، أو ابنِ
// بئر جديد قريب من البيوت» — build-another advice beside a
// stopped well ready to draw again once its maintenance is
// paid. The advisor opens the stopped well first instead of
// replacing it (V3.1298/V3.1304), and this same reason already
// names it that way beside a working well (V3.1396). The
// only-stopped case now names the same cure and routes to
// that well, either half. No well keeps build advice.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1411, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31411-water-reason-stopped-well-only-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const view = (points: Array<{
  degraded?: boolean; second?: boolean;
}>) => {
  const cubes = base.cubes.map((c: any, i: number) => {
    const p = points[i];
    return {
      ...c, owner: 'player', degraded: !!p?.degraded,
      themeId: p && !p.second ? 'well' : null,
      secondThemeId: p?.second ? 'well' : null,
    };
  });
  const reasons = satisfactionReasons({
    ...base, cubes, citizens: [], hungerFlag: false,
    needs: { ...base.needs, water: 0 },
  });
  return {
    water: reasons.find((r: any) => r.id === 'water'),
    ids: cubes.map((c: any) => c.id),
  };
};

for (const [name, points, want] of [
  ['stopped only', [{ degraded: true }], 0],
  ['stopped only second slot', [{ degraded: true, second: true }], 0],
  ['two stopped', [{ degraded: true }, { degraded: true, second: true }], 0],
] as const) {
  const v = view([...points]);
  ok(`${name}: maintenance named`,
    (v.water?.adviceAr ?? '').includes('البئر واقف صيانة'),
    v.water?.adviceAr ?? '');
  ok(`${name}: no build-another advice`,
    !(v.water?.adviceAr ?? '').includes('ابنِ'),
    v.water?.adviceAr ?? '');
  ok(`${name}: fix opens the stopped well`,
    v.water?.fix?.kind === 'cube' && v.water?.fix?.cubeId === v.ids[want],
    JSON.stringify(v.water?.fix));
}

const absent = view([]);
ok('no well keeps build advice',
  (absent.water?.adviceAr ?? '').includes('ابنِ بئر'),
  absent.water?.adviceAr ?? '');
ok('no well fix builds a well',
  absent.water?.fix?.kind === 'build' && absent.water?.fix?.themeId === 'well',
  JSON.stringify(absent.water?.fix));

const working = view([{}]);
ok('working well alone keeps add-wells advice',
  (working.water?.adviceAr ?? '').includes('زوّد الآبار'),
  working.water?.adviceAr ?? '');

for (const line of [view([{ degraded: true }]).water?.adviceAr ?? '',
  absent.water?.adviceAr ?? '', working.water?.adviceAr ?? '']) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part}`,
      part.trim().split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line), line);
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
