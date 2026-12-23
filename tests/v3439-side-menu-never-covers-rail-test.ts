// V3.439 Instinct live V3.437: crown press failed 3x and search
// button would not open because the side-menu pill/menu (fixed,
// top 68px, right edge, header z-40) covered the 56px desktop icon
// rail where crown (y~86) and search (y~143) live at lg..<2xl.
// Fix: anchor the cluster left of the rail in that band.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);

const topBar = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
const dock = readFileSync(new URL('../src/components/BuildDock.tsx', import.meta.url), 'utf8');

// Rail is 56px wide on lg+ (desktop), bottom bar below lg.
ok(dock.includes('hidden lg:flex') && dock.includes('w-[56px]'),
  'desktop rail is 56px at lg+');
ok(dock.includes('lg:hidden h-[56px]'), 'below lg rail is bottom bar');

// Cluster must clear the rail (56px + gap) in the lg..<2xl band.
ok(topBar.includes('[@media(min-width:1024px)_and_(max-width:3299.98px)]:right-[64px]'),
  'side cluster anchored left of rail at lg..<2xl');
// Below lg the right-edge anchor remains (no rail on the right there).
ok(topBar.includes('max-lg:right-[max(0.5rem,env(safe-area-inset-right))]'),
  'right-edge anchor kept below lg');
// Search panel already clears the rail the same way.
ok(dock.includes('lg:right-[64px]'), 'search panel clears rail at lg+');
// Crown and search buttons exist in the rail with their labels.
ok(dock.includes('aria-label={STRINGS.inspector.palaceTitle}'), 'crown button labelled');
ok((dock.match(/aria-label="بحث في كل شيء"/g) ?? []).length >= 2,
  'search buttons labelled desktop+mobile');

console.log(`v3439 side-menu/rail: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
