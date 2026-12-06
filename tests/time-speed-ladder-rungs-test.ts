// Noor Al-Shaab — R6 speed-ladder rungs (owner ruling 2026-12-05 22:17,
// decision 112): the tiered ladder lists EVERY integer rung x1..x10
// (plus pause). Free usable ≤ x2; x3–x10 are PRO-locked rungs in the
// same dropdown, with the same PRO badge + locked-tap → PRO panel.
// Availability only: TIME_SPEED_OPTIONS, sanitizeTimeSpeed and all
// flow math are untouched — the new rungs 3, 5, 6, 7, 8, 9 are display
// rungs exactly as 4x was (only 4x and 10x are engine-legal today —
// 10x widened in commit d274033, developer mode, decision 109).
// Folded in (owner live defect, 2026-12-05 23:17): the phone overflow
// fix — on phones the open menu must render fully inside the
// viewport (section 6); the fix moves the menu box only, never the
// `N×` rung labels.
// Run: bun tests/time-speed-ladder-rungs-test.ts
//
// The suite imports the module as a namespace so that a missing new
// export fails as named FAIL lines (not a load-time crash) — the
// failing-first run on the pre-R6 tree must show the rung-set, name
// and lock-helper failures by name.
import { readFileSync } from 'node:fs';
import * as timeSpeed from '../repo/src/game/timeSpeed';

const {
  TIME_SPEED_OPTIONS,
  TIME_SPEED_NAME_AR,
  FREE_MAX_TIME_SPEED,
  PRO_TIME_SPEED_RUNGS,
  proTimeSpeedNameAr,
  isProTier,
  sanitizeTimeSpeed,
  planIntervalTicks,
} = timeSpeed;

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// The dropdown list, derived exactly as TopBar renders it: the free
// rows are TIME_SPEED_OPTIONS capped at FREE_MAX_TIME_SPEED, the PRO
// rows are PRO_TIME_SPEED_RUNGS below the divider. The fs-scan in
// section 4 pins TopBar to render from these same constants, so this
// derivation and the rendered list cannot drift apart silently.
const freeRows = TIME_SPEED_OPTIONS.filter((s) => s <= FREE_MAX_TIME_SPEED);
const proRows = [...PRO_TIME_SPEED_RUNGS];

// 1. The rung set: free cap 2x, PRO rungs every integer 3..10.
check('free cap is 2x', FREE_MAX_TIME_SPEED === 2, `got ${FREE_MAX_TIME_SPEED}`);
check('free rows are exactly [0,1,2]',
  JSON.stringify(freeRows) === '[0,1,2]', `got ${JSON.stringify(freeRows)}`);
check('PRO rungs are exactly [3,4,5,6,7,8,9,10]',
  JSON.stringify(proRows) === '[3,4,5,6,7,8,9,10]',
  `got ${JSON.stringify(proRows)}`);

// 2. The dropdown lists every integer rung 1–10 with the exact xN
// labels (plus pause), in order, no gaps, no duplicates.
{
  const numericLabels = [
    ...freeRows.filter((s) => s > 0),
    ...proRows,
  ].map((s) => `${s}×`);
  check('dropdown numeric labels are exactly 1×..10×',
    JSON.stringify(numericLabels) ===
      '["1×","2×","3×","4×","5×","6×","7×","8×","9×","10×"]',
    `got ${JSON.stringify(numericLabels)}`);
  check('pause row is the 0 row (no × label)', freeRows[0] === 0);
  check('1× is named سرعة عادية', TIME_SPEED_NAME_AR[1] === 'سرعة عادية');
  check('2× is named سرعة مضاعفة', TIME_SPEED_NAME_AR[2] === 'سرعة مضاعفة');
  const expectedNames: Record<number, string> = {
    3: 'سرعة ثلاثة أضعاف',
    4: 'سرعة أربعة أضعاف',
    5: 'سرعة خمسة أضعاف',
    6: 'سرعة ستة أضعاف',
    7: 'سرعة سبعة أضعاف',
    8: 'سرعة ثمانية أضعاف',
    9: 'سرعة تسعة أضعاف',
    10: 'سرعة عشرة أضعاف',
  };
  for (const rung of [3, 4, 5, 6, 7, 8, 9, 10]) {
    check(`PRO rung ${rung}× is named ${expectedNames[rung]}`,
      proTimeSpeedNameAr(rung) === expectedNames[rung],
      `got ${proTimeSpeedNameAr(rung)}`);
  }
}

// 3. The locks, through the isProTier() seam: a free player is capped
// at 2x (every PRO rung locked); a PRO player opens every rung.
{
  check('isProTier() is false today (free tier until the field lands)',
    isProTier() === false);
  const lockedFn = (
    timeSpeed as unknown as {
      isTimeSpeedRungLocked?: (speed: number, isPro?: boolean) => boolean;
    }
  ).isTimeSpeedRungLocked;
  check('isTimeSpeedRungLocked exists', typeof lockedFn === 'function');
  if (typeof lockedFn === 'function') {
    for (const s of [0, 1, 2]) {
      check(`free player: ${s}× is open`, lockedFn(s) === false);
    }
    for (const s of [3, 4, 5, 6, 7, 8, 9, 10]) {
      check(`free player: ${s}× is locked`, lockedFn(s) === true);
    }
    for (const s of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      check(`PRO player: ${s}× is open`, lockedFn(s, true) === false);
    }
    for (const s of [3, 4, 5, 6, 7, 8, 9, 10]) {
      check(`explicit free tier: ${s}× is locked`, lockedFn(s, false) === true);
    }
  }
}

// 4. TopBar wiring (fs-scan): the dropdown renders from these same
// constants, the PRO badge rides the PRO map, and a locked tap opens
// the PRO placeholder panel instead of applying the speed.
{
  const topBar = readFileSync(
    new URL('../repo/src/components/TopBar.tsx', import.meta.url), 'utf8');
  check('TopBar renders the free rows from TIME_SPEED_OPTIONS capped at FREE_MAX',
    topBar.includes('TIME_SPEED_OPTIONS.filter((s) => s <= FREE_MAX_TIME_SPEED)'));
  check('TopBar renders the PRO rows from PRO_TIME_SPEED_RUNGS',
    topBar.includes('PRO_TIME_SPEED_RUNGS.map((speed) => {'));
  const proMapAt = topBar.indexOf('PRO_TIME_SPEED_RUNGS.map((speed) => {');
  const proMap = proMapAt >= 0 ? topBar.slice(proMapAt, proMapAt + 3000) : '';
  check('TopBar PRO rows carry the PRO badge (Lock + PRO)',
    proMap.includes('<Lock') && proMap.includes('PRO'));
  check('TopBar PRO rows show the exact xN label',
    proMap.includes('`${speed}×`'));
  check('TopBar decides the lock through isTimeSpeedRungLocked',
    proMap.includes('isTimeSpeedRungLocked(speed, isProTier(proTierUser, developerModePref))'));
  const lockedAt = proMap.indexOf('if (locked) {');
  const elseAt = lockedAt >= 0 ? proMap.indexOf('} else {', lockedAt) : -1;
  const lockedBlock = lockedAt >= 0 && elseAt >= 0
    ? proMap.slice(lockedAt, elseAt)
    : '';
  check('locked tap closes the list and opens the PRO panel',
    lockedBlock.includes('setSpeedMenuOpen(false)') &&
      lockedBlock.includes('setProStubOpen(true)'));
  check('locked tap never applies a speed',
    lockedBlock !== '' && !lockedBlock.includes('onTimeSpeedChange'));
  const elseBlock = elseAt >= 0 ? proMap.slice(elseAt, elseAt + 300) : '';
  check('unlocked tap applies the speed',
    elseBlock.includes('onTimeSpeedChange(speed as TimeSpeed)'));
  check('PRO placeholder panel exists (proStubOpen)',
    topBar.includes('proStubOpen && (') &&
      topBar.includes('صفحة PRO قيد التجهيز'));
}

// 5. Neutrality: the engine speed set is untouched — the new rungs
// are availability only and can never become an engine speed.
check('TIME_SPEED_OPTIONS still exactly [0,1,2,4]',
  JSON.stringify(TIME_SPEED_OPTIONS) === '[0,1,2,4]');
for (const rung of [3, 5, 6, 7, 8, 9]) {
  check(`sanitize(${rung}) -> 1 (display rung only)`,
    sanitizeTimeSpeed(rung) === 1);
  check(`planIntervalTicks(${rung}) -> 1 tick (no engine speed)`,
    planIntervalTicks(rung) === 1);
}
// 10x is engine-legal on main (commit d274033, developer mode,
// decision 109): the PRO 10x rung must run at 10x, not display 10x
// and run 1x.
check('sanitize(10) -> 10 (engine-legal PRO rung)', sanitizeTimeSpeed(10) === 10);
check('planIntervalTicks(10) -> 10 ticks (engine-legal PRO rung)', planIntervalTicks(10) === 10);

// 6. Phone overflow (owner live defect, 2026-12-05 23:17, folded
// into this build): on phones the control cluster is fixed at the
// viewport's right edge (max-sm:right-2), so a menu CENTERED on the
// button slides past the edge and its labels clip — the owner saw
// «رعة عادية», the start-of-word س (the rightmost letter) cut. On
// phones the menu must pin its edge to the button instead, and never
// exceed the viewport width. At 390px the open menu must be 100%
// visible with no clipped label. R6's numeric rung labels stay
// exactly as written (`N×`) — this fix moves the menu, never the
// labels.
{
  const topBar = readFileSync(
    new URL('../repo/src/components/TopBar.tsx', import.meta.url), 'utf8');
  // The listbox div's class list (the open menu's own box).
  const listboxAt = topBar.indexOf('role="listbox"');
  const classAt = topBar.indexOf('className="absolute', listboxAt);
  const classEnd = topBar.indexOf('"', classAt + 11);
  const listboxCls = classAt >= 0 && classEnd > classAt
    ? topBar.slice(classAt, classEnd)
    : '';
  check('phone: menu pins its right edge to the button (max-sm:right-0)',
    listboxCls.includes('max-sm:right-0'));
  check('phone: desktop centering is switched off (max-sm:left-auto)',
    listboxCls.includes('max-sm:left-auto'));
  check('phone: desktop centering is switched off (max-sm:translate-x-0)',
    listboxCls.includes('max-sm:translate-x-0'));
  check('desktop: centering is kept (left-1/2 -translate-x-1/2)',
    listboxCls.includes('left-1/2') && listboxCls.includes('-translate-x-1/2'));
  check('menu never exceeds the viewport (max-w cap)',
    listboxCls.includes('max-w-[calc(100vw-1rem)]'));
  check('menu keeps its 148px minimum width',
    listboxCls.includes('min-w-[148px]'));
  // Geometry at 390px, derived from the classes actually present.
  // The fixed cluster sits 8px (right-2) from the viewport's right
  // edge, so the button's right edge is at most 390 − 8 = 382, and
  // its center at most 382 − 12 = 370 (the button is at least
  // min-w-6 = 24px wide). The menu is 148px wide.
  //   - anchored (max-sm:right-0): the menu's right edge IS the
  //     button's right edge (≤ 382), so the 148px menu ends inside
  //     the viewport; its left edge is right − 148 — with the button
  //     sitting in the right-anchored column (right edge ≈ 345px by
  //     layout) the menu sits around [197, 345], fully inside.
  //   - centered (the bug): the menu spans [center−74, center+74]
  //     and its right edge can reach 370 + 74 = 444 — past the edge,
  //     which is exactly the owner's clipped «رعة عادية».
  const VIEWPORT = 390;
  const MENU_W = 148;
  const CLUSTER_INSET = 8; // right-2 = 0.5rem
  const buttonRightMax = VIEWPORT - CLUSTER_INSET;
  const buttonCenterMax = buttonRightMax - 12; // min-w-6 = 24px
  const anchored = listboxCls.includes('max-sm:right-0') &&
    listboxCls.includes('max-sm:left-auto') &&
    listboxCls.includes('max-sm:translate-x-0');
  const menuRightWorst = anchored
    ? buttonRightMax
    : buttonCenterMax + MENU_W / 2;
  const menuLeftBest = anchored
    ? buttonRightMax - MENU_W
    : buttonCenterMax - MENU_W / 2;
  check('phone cluster is fixed 8px from the right edge (max-sm:right-2)',
    topBar.includes('max-sm:right-2'));
  check('390px: menu right edge stays inside the viewport',
    menuRightWorst <= VIEWPORT,
    `worst right edge ${menuRightWorst} > ${VIEWPORT}`);
  check('390px: menu left edge stays inside the viewport',
    menuLeftBest >= 0,
    `left edge ${menuLeftBest} < 0`);
  // The fix moves the menu only: the rung labels are untouched —
  // both rows still render the written number (`N×`) with no wrapping.
  const freeMapAt = topBar.indexOf('TIME_SPEED_OPTIONS.filter((s) => s <= FREE_MAX_TIME_SPEED)');
  const freeMap = freeMapAt >= 0 ? topBar.slice(freeMapAt, freeMapAt + 1500) : '';
  const proMapAt = topBar.indexOf('PRO_TIME_SPEED_RUNGS.map((speed) => {');
  const proMap = proMapAt >= 0 ? topBar.slice(proMapAt, proMapAt + 3000) : '';
  check('free rows still render the written number label (`N×`)',
    freeMap.includes('`${speed}×`'));
  check('PRO rows still render the written number label (`N×`)',
    proMap.includes('`${speed}×`'));
  check('free rows still never wrap their labels',
    freeMap.includes('whitespace-nowrap'));
  check('PRO rows still never wrap their labels',
    proMap.includes('whitespace-nowrap'));
}

console.log(`\n==== TIME-SPEED-LADDER-RUNGS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
