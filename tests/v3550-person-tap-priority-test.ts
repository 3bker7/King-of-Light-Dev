// V3.550 — Instinct V3.538: tap on a lone citizen opened land
// panel (row 9, col 11), not his card. The citizen ray can also
// cross the roof behind/above him; that building hit is nearer
// the isometric camera, so nearest-wins stole the person tap.
// Law: a DIRECT citizen ray hit wins over any building hit;
// the forgiving screen-space fallback keeps nearest-wins so an
// armed placement tap near (not on) a person still targets plot.
import { readFileSync } from 'node:fs';
import { pickNearestTapTarget } from '../src/world3d/tapTargetPick';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.550', parseFloat(GAME_VERSION.slice(1)) >= 3.550, GAME_VERSION);
ok('direct citizen hit beats nearer building roof',
  pickNearestTapTarget(
    { kind: 'citizen', id: 7, distance: 130, exact: true } as never,
    { kind: 'building', id: 42, distance: 112 })?.kind === 'citizen');
ok('screen fallback citizen still loses to nearer building',
  pickNearestTapTarget(
    { kind: 'citizen', id: 7, distance: 130 },
    { kind: 'building', id: 42, distance: 112 })?.kind === 'building');
ok('citizen alone wins',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 130, exact: true } as never, null)?.id === 7);
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('engine marks direct citizen ray hit exact', engine.includes("exact: true"));
console.log(fails ? `${fails} FAIL` : 'v3550 ok');
process.exit(fails ? 1 : 0);
