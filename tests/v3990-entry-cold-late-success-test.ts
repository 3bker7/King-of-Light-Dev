// V3.990 — Instinct cold-load defect: entry card reaches 92%,
// flips to «تعثّر جزء، الدخول متاح» and never reaches ready
// even after 76s, entry itself available. Root by execution:
// any unit passing its cap on a cold load (fonts/page 1.2s,
// auth 2.5s, textures 4s) was excluded forever even when it
// later genuinely succeeded — late success never upgraded the
// unit, so percent stayed 13/14 and the stumble line stayed.
// Fix: late genuine success upgrades the unit to done (card
// reaches ready); a real failure stays failed and declared.
import { readFileSync } from 'node:fs';
import {
  awaitMilestone,
  entryProgressDetail,
  preloadTextureUnit,
  BOOT_UNITS,
} from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 13/14 done = 92% exactly, one unit missing.
const allButOne: Record<string, boolean> = {};
for (const u of BOOT_UNITS) allButOne[u.id] = true;
delete allButOne['tex-ground'];
const d92 = entryProgressDetail(allButOne, ['tex-ground'], []);
check('one missing unit is exactly 92%', d92.percent === 92, String(d92.percent));

// Texture that loads AFTER its cap: first answer false (cap),
// then late genuine load must be reported for upgrade.
class SlowImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { setTimeout(() => this.onload?.(), 60); }
}
let lateTexture: boolean | null = null;
const texResult = await (preloadTextureUnit as never as (
  src: string, ctor: unknown, cap: number, onLate?: (ok: boolean) => void,
) => Promise<boolean>)('x.jpg', SlowImage, 20, (ok) => { lateTexture = ok; });
check('texture past cap first answers not-done', texResult === false);
await sleep(90);
check('late genuine texture load reported for upgrade', lateTexture === true,
  String(lateTexture));

// Texture that errors after cap: late report is failure, stays failed.
class SlowBadImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { setTimeout(() => this.onerror?.(), 60); }
}
let lateBad: boolean | null = null;
await (preloadTextureUnit as never as (
  src: string, ctor: unknown, cap: number, onLate?: (ok: boolean) => void,
) => Promise<boolean>)('x.jpg', SlowBadImage, 20, (ok) => { lateBad = ok; });
await sleep(90);
check('late texture error stays failure', lateBad === false, String(lateBad));

// Milestone resolving after cap: timeout first, late ready reported.
let lateReady = false;
const ms = await (awaitMilestone as never as (
  p: Promise<unknown>, cap: number, onLate?: () => void,
) => Promise<string>)(sleep(60), 20, () => { lateReady = true; });
check('milestone past cap first answers timeout', ms === 'timeout', ms);
await sleep(90);
check('late genuine milestone ready reported for upgrade', lateReady === true);

// Milestone rejecting after cap: no late-ready upgrade.
let lateReadyBad = false;
const msBad = await (awaitMilestone as never as (
  p: Promise<unknown>, cap: number, onLate?: () => void,
) => Promise<string>)(
  sleep(60).then(() => { throw new Error('x'); }), 20,
  () => { lateReadyBad = true; });
check('rejecting milestone past cap answers timeout', msBad === 'timeout', msBad);
await sleep(90);
check('late milestone rejection never upgrades', lateReadyBad === false);

// Entry wiring: late success clears timeout/failed state; auth
// restore arriving after its cap clears the auth timeout flag.
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('entry wires late milestone upgrade',
  entry.includes('onLate') || entry.includes('late'));
check('entry clears timed-out step on late success',
  /setTimedOutSteps\(\(prev\) => \(\{ \.\.\.prev, \[id\]: false \}\)\)/.test(entry));
check('entry upgrades late texture and clears failed',
  entry.includes('setFailedUnits((prev) => prev.filter'));
check('auth callback clears auth timeout on real restore',
  entry.includes('setAuthTimedOut(false)'));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.990', ver >= 990, GAME_VERSION);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
