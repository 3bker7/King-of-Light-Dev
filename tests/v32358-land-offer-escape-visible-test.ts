// V3.2358 — land-offer Escape honesty (team audit GO):
// landOfferOpen implied armedToolOpen (offer needs the
// theme armed) and armed-tool sits above land-offer in
// the order, so the land-offer branch was unreachable:
// one Escape disarmed the tool AND hid the offer bar,
// unlike its own «إلغاء» button which cancels only the
// offer and keeps placement. pendingLandBuild also
// survived the disarm, so re-arming the same theme from
// a hint/fax revived the stale offer unclicked.
// Fix: details memo moves above the Escape effect,
// landOfferVisible = details !== null (render truth),
// armed-tool case cancels a visible offer first, hint/
// fax arming clears pending like handleSelectBuildTheme,
// return pill reads visible not raw.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { sideReturnVisible, topmostEscapeLayer } from '../src/game/lastPanel';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2358', Number(GAME_VERSION.replace('V3.', '')) >= 2358, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32358-land-offer-escape-visible-test.ts'));

const app = readFileSync('src/App.tsx', 'utf8');
// Details memo now sits before the Escape effect (no TDZ).
const memoAt = app.indexOf('const landBuildOfferDetails = useMemo');
const escAt = app.indexOf('const layer = topmostEscapeLayer');
ok('details memo before escape effect', memoAt > 0 && memoAt < escAt);
ok('visible boolean from details',
  app.includes('const landOfferVisible = landBuildOfferDetails !== null;'));
// Escape map reads render truth, deps carry it.
const esc = app.slice(escAt, app.indexOf('adviceNoticeOpen', escAt));
ok('escape landOfferOpen reads visible',
  esc.includes('landOfferOpen: landOfferVisible'));
const depsStart = app.indexOf('worldUser,\n  ]);', escAt);
const deps = app.slice(app.lastIndexOf('  }, [', depsStart), depsStart);
ok('deps include landOfferVisible', deps.includes('landOfferVisible'));
// armed-tool case: visible offer cancels first, tool stays.
const armedAt = app.indexOf("case 'armed-tool':");
const armed = app.slice(armedAt, app.indexOf("case 'inspected-theme':", armedAt));
ok('armed-tool cancels visible offer first',
  armed.includes('if (landOfferVisible)') &&
  armed.indexOf('setPendingLandBuild(null)') <
    armed.indexOf('cancelPlacement()'));
const cancelAt = app.indexOf('const cancelPlacement = () => {');
const cancelBody = app.slice(cancelAt, cancelAt + 700);
ok('armed-tool disarm also clears pending',
  armed.includes('cancelPlacement()') &&
  cancelBody.includes('setPendingLandBuild(null)'));
// Hint/fax arming clears pending (no stale revival).
for (const fn of ['handleFixHint', 'handleBuildHouseFromFax']) {
  const at = app.indexOf(`const ${fn} =`);
  const body = app.slice(at, app.indexOf('setActiveBuildTheme(', at));
  ok(`${fn} clears pending before arming`,
    body.includes('setPendingLandBuild(null)'));
}
// Return pill reads visible, not raw offer.
const pillAt = app.indexOf('sideReturnVisible(lastPanel');
const pill = app.slice(pillAt, app.indexOf('noticeOpen', pillAt));
ok('return pill modalOpen reads visible',
  pill.includes('landOfferVisible') &&
  !pill.includes('Boolean(landBuildOffer)'));
// Order truth: armed-tool still wins over land-offer, so
// the in-case branch is the reachable path (both sizes
// share the same layer order; bar z-30 bottom-4, pill
// z-130 bottom-150 — geometry pins below).
const closedPanels = {
  objectivesOpen: false, provincesOpen: false,
  openBuildCategory: null, advisorOpen: false,
  bankOpen: false, bourseOpen: false, settingsOpen: false,
  notificationsOpen: false, stockOpen: false, hudDetail: null,
  marketOpen: false, embassyOpen: false, sharedOpen: false,
  worldMapOpen: false, designsOpen: false, searchOpen: false,
  officeTab: null, palaceOpen: false, citizenOpen: false,
};
const layer = topmostEscapeLayer({
  panels: closedPanels, armedToolOpen: true, landOfferOpen: true,
});
ok('armed-tool is topmost over land-offer',
  layer?.kind === 'armed-tool', JSON.stringify(layer));
// Pill behaviour both viewports: hidden only while the
// visible bar (modalOpen) stands; 390x844 pill top
// 844-150-44=650, 844x390 pill top 390-150-44=196,
// bar bottom gap 16 in both.
ok('pill hidden while visible offer bar stands',
  !sideReturnVisible({ kind: 'bank' },
    { ...closedPanels, modalOpen: true }));
ok('pill returns when offer bar invisible',
  sideReturnVisible({ kind: 'bank' },
    { ...closedPanels, modalOpen: false }));
ok('portrait pill geometry pin',
  app.includes('bottom-[calc(150px+env(safe-area-inset-bottom))] z-[130]') &&
  844 - 150 - 44 === 650);
ok('landscape pill/bar geometry pins',
  390 - 150 - 44 === 196 &&
  app.includes('absolute bottom-4 left-1/2 -translate-x-1/2 z-30'));

console.log(`v32358 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
