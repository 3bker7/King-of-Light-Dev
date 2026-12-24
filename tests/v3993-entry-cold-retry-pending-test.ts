// V3.993 — Instinct on V3.991: cold-load entry card reaches
// 92% at 13s, flips to «تعثّر جزء، الدخول متاح» at 18s and
// never reaches «مملكتك جاهزة» by 53s, entry itself available.
// Root by execution: a unit whose cap elapses while its load
// is STILL pending was classified timed-out/failed and removed
// from pending, so the card declared loading over (stumble)
// while the load had not finished; and a hung texture Image
// (neither onload nor onerror) or a rejected auth subscribe
// never got a second attempt, so no late success could ever
// arrive to upgrade the unit (V3.990 only handled arrival).
// Fix: timed-out-but-loading stays pending (card shows the
// real percent, stall note names it), texture preload retries
// once cache-busted, auth subscribe retries once and a real
// callback clears failure marks. Genuine final failure still
// declares the stumble; percent is never faked.
import { readFileSync } from 'node:fs';
import {
  BOOT_UNITS,
  entryProgressDetail,
  preloadTextureUnit,
} from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// --- timed-out but still loading = pending, not stumble ---
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const minusTex = { ...all }; delete minusTex['tex-water'];
const timedOutDetail = entryProgressDetail(minusTex, [], ['tex-water']);
check('timed-out loading unit stays 92% and not done',
  timedOutDetail.percent === 92 && timedOutDetail.doneUnits === 13
  && timedOutDetail.timedOutUnits === 1,
  JSON.stringify(timedOutDetail));
check('timed-out loading unit is still pending (named)',
  timedOutDetail.pending.length === 1
  && timedOutDetail.pending[0].includes('بحر'),
  JSON.stringify(timedOutDetail.pending));
const loadingView = entryLoadingStoryStartView({
  doneUnits: timedOutDetail.doneUnits, totalUnits: 14, percent: 92,
  failedUnits: 0, timedOutUnits: timedOutDetail.timedOutUnits,
  pendingUnits: timedOutDetail.pending.length,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('card shows real loading percent while unit still loads',
  loadingView.linesAr.some((l) => l.includes('التحميل 92%'))
  && !loadingView.linesAr.some((l) => l.includes('تعثّر')),
  JSON.stringify(loadingView.linesAr));
const failedView = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: 14, percent: 92,
  failedUnits: 1, timedOutUnits: 0, pendingUnits: 0,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('genuine final failure still declares the stumble',
  failedView.linesAr.some((l) => l.includes('تعثّر')),
  JSON.stringify(failedView.linesAr));

// --- V3.2710: hung/slow first attempt is NOT re-downloaded ---
// (cap timeout beside a still-flying original duplicated all
// three textures full on V3.2709 cold; only error retries.)
let instances = 0;
const srcs: string[] = [];
class HangThenOkImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private mine = ++instances;
  set src(v: string) {
    srcs.push(v);
    if (this.mine > 1) setTimeout(() => this.onload?.(), 10);
    // first attempt hangs: neither load nor error, ever.
  }
}
let lateOk: boolean | null = null;
const firstAnswer = await preloadTextureUnit(
  '/textures/water-flow.jpg', HangThenOkImage as never, 30,
  (ok) => { lateOk = ok; },
);
check('hung texture first answers not-done at cap', firstAnswer === false);
await sleep(120);
check('hung texture is not re-downloaded beside itself', instances === 1,
  String(instances));
check('hung texture final failure declared by 2x cap', lateOk === false,
  String(lateOk));

// --- every attempt hangs: final failure declared, bounded ---
let hangInstances = 0;
class AlwaysHangImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { hangInstances++; }
  set src(_v: string) { /* hangs forever */ }
}
let lateHang: boolean | null = null;
const hangFirst = await preloadTextureUnit(
  '/textures/ground-atlas.jpg', AlwaysHangImage as never, 30,
  (ok) => { lateHang = ok; },
);
check('always-hung texture first answers not-done', hangFirst === false);
await sleep(160);
check('always-hung texture one download then final failure',
  hangInstances === 1 && lateHang === false,
  `${hangInstances} ${String(lateHang)}`);

// --- erroring texture: final failure, never done ---
class BadImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) { setTimeout(() => this.onerror?.(), 5); }
}
let lateBad: boolean | null = null;
const badFirst = await preloadTextureUnit(
  '/textures/terrain-patterns.jpg', BadImage as never, 1000,
  (ok) => { lateBad = ok; },
);
check('erroring texture answers not-done', badFirst === false);
await sleep(80);
check('erroring texture final failure reported', lateBad === false,
  String(lateBad));

// --- entry wiring: failed only on final, auth retry + clear ---
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('entry marks texture failed only on final settle',
  entry.includes('final texture failure'));
check('auth subscribe retries after rejection',
  entry.includes('authAttempts < 2'));
check('auth callback clears failure marks on real restore',
  entry.includes("prev.filter((x) => x !== 'auth')"));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.993', ver >= 993, GAME_VERSION);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
