// V3.252: build menu without confusion. Every buildable building
// appears exactly once, in its natural THEMES[id].category (coal mine
// is not food, brick kiln is not food, rubber grove is not industry).
// Locked buildings inside an open category — and a fully locked
// category like mines at level 1 — stay VISIBLE dimmed with a lock,
// their name and the unlock level, on phone and desktop; they cannot
// be built, but the «؟» info card still opens without spending.
// Level lock is distinguished from gold/material shortage.
import { readFileSync } from 'node:fs';
import { CATEGORY_ORDER, CATEGORY_THEMES, THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

// 1) Exactly once, in the natural category; crown landmarks nowhere.
const seen = new Map<string, string[]>();
for (const cat of CATEGORY_ORDER) {
  for (const id of CATEGORY_THEMES[cat]) {
    seen.set(id, [...(seen.get(id) ?? []), cat]);
  }
}
let exactlyOnceNatural = true;
let landmarksAbsent = true;
for (const def of Object.values(THEMES)) {
  const places = seen.get(def.id) ?? [];
  if (def.category === null) {
    if (places.length !== 0) landmarksAbsent = false;
  } else if (places.length !== 1 || places[0] !== def.category) {
    exactlyOnceNatural = false;
    console.log('  misplaced:', def.id, 'natural', def.category, 'shown in', places);
  }
}
ok(exactlyOnceNatural, 'every buildable building appears once in its natural category');
ok(landmarksAbsent, 'palace/diamond shop/signal tower stay out of the build menu');
ok(seen.get('coal_mine')?.join() === 'mines', 'coal mine only in mines, not food/industry');
ok(seen.get('brick_kiln')?.join() === 'industry', 'brick kiln only in industry, not food');
ok(seen.get('rubber_grove')?.join() === 'food', 'rubber grove only in food, not industry');
const totalShown = [...seen.values()].reduce((a, p) => a + p.length, 0);
const buildable = Object.values(THEMES).filter((d) => d.category !== null).length;
ok(totalShown === buildable, `menu shows all ${buildable} buildable buildings (${totalShown})`);

// 2) Locked buildings are rendered, not filtered away.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok(!dock.includes('openUnlockedThemes'),
  'render list is not filtered to unlocked themes only');
ok(dock.includes('isLocked'), 'locked state is computed per building card');
ok(dock.includes('STRINGS.buildDock.lockedAtLevel'),
  'locked card names the unlock level');
ok((STRINGS.buildDock as any).lockedAtLevel?.(2)?.includes('2'),
  'locked text carries the unlock level number');
ok(dock.includes('<Lock'), 'locked card shows a lock icon');
ok(dock.includes('opacity-55 grayscale') || dock.includes('grayscale'),
  'locked/unaffordable card is dimmed');
// The select/build button is disabled for locked, the info button is not.
ok(/disabled=\{isLocked/.test(dock), 'locked building cannot be selected/built');
const infoBtn = dock.slice(dock.indexOf('onClick={() => onOpenInfo(id)}') - 200,
  dock.indexOf('onClick={() => onOpenInfo(id)}') + 200);
ok(infoBtn.includes('onOpenInfo(id)') && !infoBtn.includes('disabled'),
  'info «؟» button opens for locked buildings too, without spending');
// Both phone and desktop panels render the same cards, and a fully
// locked category (mines at level 1) still opens its panel.
ok((dock.match(/renderThemeCards\(\)/g) ?? []).length >= 2,
  'phone and desktop both render the theme cards');
ok(!dock.includes('openUnlockedThemes.length > 0'),
  'fully locked category panel is not suppressed');

// 3) Lock vs shortage are different, named reasons.
ok(dock.includes('STRINGS.buildDock.notEnoughGoldFor'),
  'gold shortage has its own named reason');
ok(dock.includes('STRINGS.buildDock.materialsShort'),
  'material shortage has its own named reason');
ok((STRINGS.buildDock as any).notEnoughGoldFor?.(90)?.includes('90'),
  'gold shortage names the needed amount');

console.log(`v3252 build-menu: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
