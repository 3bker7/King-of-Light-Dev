// V3.1671 — mosque panel counts printed bare with no unit:
// kingdom mosques, standing/maintenance mosques, per-mosque and
// total capacity, selected/completed worshippers (kingdom and
// here), buffed citizens and last-prayer attendance all ended in
// naked numbers, while the lines beside them name «نقطة» /
// «دقيقة» / «ظاهرًا» and the advisor names the same capacity as
// worshippers («المصلين أكثر من سعة المسجد»). Name mosques,
// worshippers and citizens. Display only, no numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1671, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31671-mosque-count-units-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const mosque = fresh.cubes.find((c) => c.themeId === 'mosque')!;
const emptyPlayer = fresh.cubes.filter(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
);
const active: GameState = {
  ...fresh,
  activePrayer: {
    id: 99, day: fresh.day, key: 'dhuhr', nameAr: 'الظهر',
    triggerAbsMinute: 720, deadlineAbsMinute: 725,
    attendees: [
      { citizenId: 7, mosqueCubeId: mosque.id, mosqueSlot: 0 },
      { citizenId: 6, mosqueCubeId: emptyPlayer[0].id, mosqueSlot: 0 },
    ],
    completedCitizenIds: [7], logged: false,
  },
  prayerLog: [{ day: 3, key: 'asr', attendance: 4 }],
  citizens: fresh.citizens.map((c) =>
    c.id === 7 ? { ...c, prayerBuffUntil: 10_000 } : c
  ),
};
const view = mosquePrayerSatisfactionExistenceView(active, mosque.id, 0);
const text = view.linesAr.join('\n');

ok('kingdom mosques name mosques',
  text.includes('مسجد المملكة: 1 مسجد.'), text);
ok('standing/maintenance name mosques',
  text.includes('قائم 1 مسجد · واقف صيانة 0 مسجد.'), text);
ok('per-mosque capacity names worshippers',
  text.includes('السعة 24 مصليًا لكل مسجد قائم.'), text);
ok('total capacity names worshippers',
  text.includes('السعة كلها دلوقتي 24 مصليًا.'), text);
ok('session counts name citizens',
  text.includes('اتختار 2 مواطنان · كمل 1 مواطن.'), text);
ok('here counts name citizens',
  text.includes('للمسجد ده: 1 مواطن · كمل 1 مواطن.'), text);
ok('buffed citizens named',
  text.includes('عنده النشاط دلوقتي 1 مواطن.'), text);
ok('last attendance names citizens',
  text.includes('كملها 4 مواطنين.'), text);
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('inspector last attendance names citizens',
  inspector.includes('كملها {citizensCountAr(lastPrayer.attendance)}'),
  'bare inspector attendance');
ok('every line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
