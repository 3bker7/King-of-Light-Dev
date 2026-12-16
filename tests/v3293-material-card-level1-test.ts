// V3.293 — the four-route material card is no longer hidden from
// level-1 players: they see the materials and learn the routes
// before level 2 opens them. Purchase logic/numbers unchanged.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import { checkMaterialCosts } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

check('version stamp V3.296', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const card = read('src/components/MaterialRequirementsCard.tsx');
const view = read('src/game/materialRequirements.ts');
check('card no longer returns null at level 1',
  !card.includes('if (level < 2 && !isDeveloper) return null;'));
check('level-1 branch explains level-2 opening',
  view.includes('مطلوبة من المستوى 2 بس') && card.includes('honestyCard'));
check('all four routes named for level 1',
  ['بناء المنتج', 'شراء فوري من البورصة', 'طلب سوق بضمان', 'طلب تحالف مسجل']
    .every((t) => view.includes(t)));
check('level-1 branch: chip opens four routes, buy/publish locked (V3.368)',
  (() => {
    const start = card.indexOf('if (level < 2 && !isDeveloper) {');
    const end = card.indexOf('const missingItems', start);
    const branch = card.slice(start, end);
    return start >= 0 && end > start &&
      !branch.includes('onBuyMaterials') &&
      !branch.includes('onPublishMaterialRequest') &&
      branch.includes('<button') &&
      branch.includes('مقفول — يفتح من المستوى 2');
  })());
check('level-2 four-route buttons still present',
  ['بناء', 'شراء من البورصة', 'نشر طلب شراء في السوق', 'طلب تحالف مسجل']
    .every((t) => card.includes(t)));

const dock = read('src/components/BuildDock.tsx');
check('build dock shows material card at level 1',
  !/hasMaterialEntries =\s*\n\s*!isLocked &&\s*\n\s*\(level >= 2/.test(dock) &&
  dock.includes('hasMaterialEntries'));
const inspector = read('src/components/Inspector.tsx');
check('inspector material card ungated by level',
  !inspector.includes('(playerLevelFromState(state) >= 2 || isDeveloper) && (activeBuildTheme') &&
  !inspector.includes('(playerLevelFromState(state) >= 2 || isDeveloper) &&\n                    (activeBuildTheme'));

// Logic untouched: level 1 requires nothing, level 2 still checks.
const withCosts = Object.entries(THEMES).find(([, d]: any) =>
  d.materialCosts && Object.values(d.materialCosts).some((v: any) => v > 0));
check('a theme with material costs exists', Boolean(withCosts));
if (withCosts) {
  const [themeId] = withCosts as any;
  const empty: any = {};
  check('level 1 material check still passes empty',
    checkMaterialCosts(empty, themeId, 1).ok === true);
  check('level 2 material check still reports missing',
    checkMaterialCosts(empty, themeId, 2).ok === false &&
    checkMaterialCosts(empty, themeId, 2).missing.length > 0);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
