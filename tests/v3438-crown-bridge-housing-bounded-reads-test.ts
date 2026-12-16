// V3.438 Instinct live V3.436: crown still did not open the palace,
// middle bridge demolition split silently, housing queue/homeless and
// hotel wording unclear. AUD-18: spawn scanned whole collections and
// embassy/referral reads were unbounded or silently capped.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { pickSpawnCellInWindow } from '../src/net/worldSpawn';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 23);
let st: any = createFreshGameState(T, 11, createSeededRng(11));
const cubeAt = (row: number, col: number) =>
  st.cubes.find((c: any) => c.row === row && c.col === col);
st = { ...st, bridges: [5, 6, 7].map((col, i) => ({
  id: i + 1, kind: 'wooden', row: 5, col, dir: 'E',
})) };
st = gameReducer(st, { type: 'DEMOLISH_BRIDGE', cubeId: cubeAt(5, 6).id } as never);
ok(st.bridges.length === 2, 'middle segment removed, two remain');
ok(st.toasts.at(-1).message.includes('الكوبري انفصل لجزئين'),
  'split toast named on panel path', st.toasts.at(-1).message);

st = { ...st, bridges: [{ id: 9, kind: 'stone', row: 4, col: 4, dir: 'E' }] };
st = gameReducer(st, { type: 'DEMOLISH_BRIDGE', cubeId: cubeAt(4, 5).id } as never);
ok(st.bridges.length === 0, 'stone second cell demolishes segment');

const cubes: any[] = [
  { id: 1, owner: 'player', themeId: 'hotel', row: 0, col: 0 },
  { id: 2, owner: 'player', themeId: 'house', row: 0, col: 1 },
];
const citizens: any[] = [
  { id: 1, homeCubeId: null, hotelCubeId: 1, age: 30, spouseId: null, childrenIds: [] },
  { id: 2, homeCubeId: null, hotelCubeId: null, age: 31, spouseId: null, childrenIds: [] },
  { id: 3, homeCubeId: 2, hotelCubeId: null, age: 32, spouseId: null, childrenIds: [] },
];
const view = housingCapacityView(citizens, cubes, 0);
ok(view.homeless === 2 && view.hotelResidents === 1 && view.withoutAnyRoof === 1,
  'hotel resident separated from no-roof', JSON.stringify(view));
ok(view.linesAr.join(' ').includes('يؤويهم فعلًا'), 'hotel actually shelters wording');

const full: Array<{ wx: number; wy: number }> = [];
for (let wx = -3; wx <= 3; wx++) for (let wy = -3; wy <= 3; wy++) full.push({ wx, wy });
ok(pickSpawnCellInWindow(full, 3) === null, 'full window expands, never guesses');
const expanded = pickSpawnCellInWindow(full, 7);
ok(expanded !== null && Math.max(Math.abs(expanded.wx), Math.abs(expanded.wy)) === 4,
  'expanded window proves ring candidate', JSON.stringify(expanded));
ok(pickSpawnCellInWindow([{ wx: 10, wy: 0 }], 3) === null,
  'far kingdom outside window not invented');
ok(pickSpawnCellInWindow([], 3) === null, 'empty window expands to any-check');

const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('const palace = findPalaceCube(state.cubes);') &&
   app.includes('setSelectedCubeId(palace?.id ?? null);') &&
   app.includes('setKingdomCardOpen(!palace);'),
  'crown selects palace card, summary only fallback');
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok(toasts.includes('isVerdictToastKind(t.kind)'), 'newest action toast always visible (V3.445 one verdict law)');
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok(overlay.includes('بلا أي سقف: {housingView.withoutAnyRoof}'),
  'housing first strip queue/homeless/hotel/no-roof');
const auth = readFileSync('src/net/worldAuth.ts', 'utf8');
ok(!auth.includes("getDocs(collection(services.db, 'worldKingdoms'))") &&
   !auth.includes("getDocs(collection(services.db, 'worldCells'))") &&
   auth.includes('SPAWN_WINDOW_RADII') && auth.includes('limit(columnCap)'),
  'spawn bounded windows, no whole-collection scan');
const emb = readFileSync('src/net/worldEmbassies.ts', 'utf8');
// V3.441 superseded the saturation-unknown guard with cursor
// paging: bounded per page, complete past 100, never truncated.
ok(emb.includes('startAfter(cursor)') &&
   emb.includes('limit(EMBASSY_AGREEMENTS_PAGE_SIZE)') &&
   !emb.includes('limit(101)'),
  'embassy bounded per page, cursor-paged past 100');
const ref = readFileSync('src/net/referral.ts', 'utf8');
ok(ref.includes('getCountFromServer') && !ref.includes('limit(1000)'),
  'referral invited aggregate count');

let sim = st;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute simulation clean');
console.log(`v3438: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
