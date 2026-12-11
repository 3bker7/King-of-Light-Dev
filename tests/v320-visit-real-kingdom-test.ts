// V3.20 — visiting shows the brother's REAL kingdom (buildings/layout),
// not a generic white castle.
// Run: bun tests/v320-visit-real-kingdom-test.ts
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
let shape: any = null;
try { shape = await import('../src/game/kingdomShape'); } catch {}
check('kingdomShape module exists', !!shape);
if (shape) {
  const cubes = [
    { owner: 'player', row: 5, col: 5, themeId: 'palace', secondThemeId: null },
    { owner: 'player', row: 5, col: 6, themeId: 'house', secondThemeId: 'house' },
    { owner: 'player', row: 6, col: 5, themeId: 'farm', secondThemeId: null },
    { owner: 'player', row: 6, col: 6, themeId: 'clinic', secondThemeId: null },
    { owner: 'none', row: 0, col: 0, themeId: 'shop', secondThemeId: null },
  ];
  const s = shape.buildKingdomShape(cubes);
  check('shape captures real buildings+layout', s.cells.length === 5 && s.counts.house === 2 && s.counts.clinic === 1, JSON.stringify(s));
  check('shape carries no gold/citizens (privacy)', !('gold' in s) && !('citizens' in s));
  const clean = shape.sanitizeKingdomShape({ cells: [{ r: 1, c: 2, theme: 'house' }, { r: 99, c: 0, theme: 'evil' }, 'x'] });
  check('sanitizer drops forged cells', clean.cells.length === 1);
  check('summary names real buildings in Arabic', shape.shapeBuildingSummaryAr(s).includes('عيادة'));
}
const engine = read('src/world3d/WorldEngine.ts');
check('engine renders neighbour from real shape, not fixed white blocks',
  engine.includes('n.shape?.cells') && engine.includes('THEME_STYLE'));
const auth = read('src/net/worldAuth.ts');
check('shape published best-effort (never blocks sign-in)', auth.includes('kingdomShapes') && /publishKingdomShape/.test(auth));
const map = read('src/net/worldMap.ts');
check('shapes fetched and merged for neighbours', map.includes('kingdomShapes'));
check('firestore rules allow kingdomShapes owner-write/signed-read', read('firestore.rules').includes('match /kingdomShapes/{uid}'));
const app = read('src/App.tsx');
check('visit banner lists real buildings', app.includes('shapeBuildingSummaryAr'));
check('version V3.20', read('src/game/updateGuard.ts').includes("'V3.20'") && read('index.html').includes('V3.20'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
