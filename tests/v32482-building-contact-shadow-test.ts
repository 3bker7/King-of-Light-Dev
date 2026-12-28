// V3.2482 — owner defect: buildings look
// shiny/floating, no contact shadow (Instinct
// live). Blob existed but weak: plane 9.2/4.8
// is SMALLER than foundation 10.6/5.6, so the
// darkening never reaches past the foundation
// edge; texture alpha 0.54 x opacity 0.72 =
// 0.39 centre, ~0.1 at building perimeter.
// Ground is MeshBasicMaterial and receives no
// shadow-map shadow, so blob is the only
// grounding. Fix: shadow plane larger than
// foundation, stronger gradient, day opacity
// up; night tint formula follows.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const b = readFileSync('src/world3d/buildings.ts', 'utf8');
const w = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const t = readFileSync('src/world3d/textures.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2485', Number(GAME_VERSION.replace('V3.', '')) >= 2485, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32482-building-contact-shadow-test.ts'));

const num = (re: RegExp, s: string) => {
  const m = s.match(re); return m ? parseFloat(m[1]) : NaN;
};
const foundFull = num(/foundationFull = new THREE\.PlaneGeometry\(([\d.]+)/, b);
const foundHalf = num(/foundationHalf = new THREE\.PlaneGeometry\(([\d.]+)/, b);
const shFull = num(/shadowFull = new THREE\.PlaneGeometry\(([\d.]+)/, b);
const shHalf = num(/shadowHalf = new THREE\.PlaneGeometry\(([\d.]+)/, b);
ok('full shadow extends past foundation', shFull > foundFull, `${shFull} vs ${foundFull}`);
ok('half shadow extends past foundation', shHalf > foundHalf, `${shHalf} vs ${foundHalf}`);
ok('full shadow margin sane (<=1.35x foundation)',
  shFull / foundFull <= 1.35, `${shFull / foundFull}`);
ok('half shadow margin sane (<=1.35x foundation)',
  shHalf / foundHalf <= 1.35, `${shHalf / foundHalf}`);

const a0 = num(/addColorStop\(0, 'rgba\(26, 18, 10, ([\d.]+)\)'\)/, t);
const aMid = num(/addColorStop\(0\.55, 'rgba\(26, 18, 10, ([\d.]+)\)'\)/, t);
const op = num(/blobShadow: new THREE\.MeshBasicMaterial\(\{[^}]*opacity: ([\d.]+)/s, b);
// Audit: centre is hidden under body; measure
// where eye checks contact: wall/corner/edge.
// Gradient stops: r=6px a0, 0.55*64 aMid, 60px 0
// of 64px half-plane; linear interp between.
const alphaAt = (rWorld: number, plane: number) => {
  const px = (rWorld / (plane / 2)) * 64;
  const stops: [number, number][] = [[6, a0], [35.2, aMid], [60, 0]];
  if (px <= 6) return a0 * op;
  for (let i = 1; i < stops.length; i++) {
    if (px <= stops[i][0]) {
      const [x0, y0] = stops[i - 1], [x1, y1] = stops[i];
      return (y0 + (y1 - y0) * (px - x0) / (x1 - x0)) * op;
    }
  }
  return 0;
};
ok('full wall alpha >= 0.22', alphaAt(3.0, shFull) >= 0.22, `${alphaAt(3.0, shFull)}`);
ok('full corner alpha >= 0.12', alphaAt(4.24, shFull) >= 0.12, `${alphaAt(4.24, shFull)}`);
ok('full foundation edge alpha > 0.03', alphaAt(5.3, shFull) > 0.03, `${alphaAt(5.3, shFull)}`);
ok('half wall alpha >= 0.22', alphaAt(1.5, shHalf) >= 0.22, `${alphaAt(1.5, shHalf)}`);
ok('shared texture unchanged for people/animals', a0 === 0.58 && aMid === 0.72, `${a0}/${aMid}`);
ok('gradient still fades to zero', t.includes("addColorStop(1, 'rgba(26, 18, 10, 0)')"));
ok('night tint follows day opacity',
  w.includes(`materials.blobShadow.opacity = ${op} - sky.darkness`));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
