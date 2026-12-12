// V3.86 — honest, fast entry (dev only, over V3.84/01397e8).
// Texture failure != done; settings storage failure != success;
// screen paints before initialize and initialize is split into phases;
// refresh guard cannot hang and has no 600ms hold; progress is exact
// completed/total units, never a fake 100; exact owner 30s text;
// real applicable tip + kingdom message, no technical words.
// Run: bun tests/v386-entry-honest-fast-test.ts
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
import * as refresh from '../src/components/loadingRefresh';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const HINT = 'لو طال اكتر من 30 ثانية اضغط على زر الريفريش لتأكيد الاتصال بالانترنت ودخول مملكتك';

// --- texture failure is not an achievement ---
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(v: string) { queueMicrotask(() => (v.includes('bad') ? this.onerror?.() : this.onload?.())); }
}
const preload = (boot as any).preloadTextureUnit;
check('texture preload helper exists', typeof preload === 'function');
if (preload) {
  check('texture load success = true', (await preload('/ok.jpg', FakeImage)) === true);
  check('texture load failure = false (not done)', (await preload('/bad.jpg', FakeImage)) === false);
}
const entry = read('src/components/EntryExperience.tsx');
check('entry never marks texture done on error', !/img\.onerror\s*=\s*doneUnit/.test(entry) && entry.includes('preloadTextureUnit'));

// --- settings: storage failure is not success ---
const prep = (boot as any).prepareInternalSettings;
const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('blocked'); } };
const rFail = prep(throwing);
check('settings all-fail storage => ok=false, no unit true',
  rFail.ok === false && Object.values(rFail.units).every((v: any) => v === false), JSON.stringify(rFail));
const rNull = prep(null);
check('settings no storage => ok=false', rNull.ok === false && Object.values(rNull.units).every((v: any) => v === false));
const store = new Map<string, string>([['noor:quality-mode', 'bogus'], ['noor:perf-overlay', 'x'], ['noor:pending-identity', '{bad']]);
const good = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
const rGood = prep(good);
check('settings repair success => ok=true all units, values fixed',
  rGood.ok === true && Object.values(rGood.units).every((v: any) => v === true)
  && store.get('noor:quality-mode') === 'auto' && store.get('noor:perf-overlay') === '0' && !store.has('noor:pending-identity'),
  JSON.stringify(rGood));
// one unit fails, others still honestly counted
const partial = { getItem: (k: string) => (k === 'noor:quality-mode' ? 'bogus' : null), setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
const rPart = prep(partial);
check('settings partial failure: failed unit false, others true, ok=false',
  rPart.ok === false && rPart.units['settings-quality'] === false && rPart.units['settings-perf'] === true, JSON.stringify(rPart));

// --- milestone rejection is failure, timeout is timeout, neither is success ---
check('rejected milestone = failed', (await boot.awaitMilestone(Promise.reject(new Error('x')), 40)) === 'failed');
check('never milestone = timeout', (await boot.awaitMilestone(new Promise(() => {}), 20)) === 'timeout');
check('settled milestone = ready', (await boot.awaitMilestone(Promise.resolve(), 40)) === 'ready');

// --- exact progress from completed units, no fake 100 ---
const detail = (boot as any).entryProgressDetail;
const all: any = {}; boot.BOOT_UNITS.forEach((u) => { all[u.id] = true; });
check('0 units = 0%', detail({}).percent === 0 && detail({}).doneUnits === 0);
check('all units = 100%', detail(all).percent === 100 && detail(all).doneUnits === detail(all).totalUnits);
const minusTex = { ...all }; delete minusTex['tex-water'];
check('one failed texture => <100 and exact count',
  detail(minusTex, ['tex-water']).percent === Math.floor(((detail(all).totalUnits - 1) / detail(all).totalUnits) * 100)
  && detail(minusTex, ['tex-water']).percent < 100
  && detail(minusTex, ['tex-water']).failedUnits === 1
  && !detail(minusTex, ['tex-water']).pending.some((p: string) => p.includes('بحر')));
check('screen+app+save phases are real counted units',
  ['screen', 'app', 'save-read', 'save'].every((id) => boot.BOOT_UNITS.some((u) => u.id === id)));
check('entry shows أنجزنا X من Y', /أنجزنا \{detail\.doneUnits\} من \{detail\.totalUnits\}/.test(entry));

// --- screen first, initialize split ---
const main = read('src/main.tsx');
check('main does not statically import App (screen first)', !/import App from/.test(main) && main.includes("import('./App"));
check('main renders boot screen before loading App',
  main.indexOf('BootFirstScreen') >= 0 && main.indexOf('BootFirstScreen') < main.indexOf("import('./App"));
check('main yields to paint between phases', (main.match(/await yieldToScreen/g) || []).length >= 2);
const initSrc = read('src/game/initializeGame.ts');
check('initialize split into yielded phases', /initializeGamePhased/.test(initSrc) && (initSrc.match(/await yieldToScreen/g) || []).length >= 3);
check('main runs phased initialize after App load', main.includes('initializeGamePhased'));

// --- refresh: no 600ms, guard cannot hang, single press, fast ---
const lib = read('src/components/loadingRefresh.ts');
const html = read('index.html');
check('no 600ms hold anywhere in refresh paths', !/setTimeout\([^)]*600/.test(lib) && !/setTimeout\([^)]*600/.test(html) && !lib.includes('600'));
check('exact 30s text in lib + boot fallback', lib.includes(HINT) && html.includes(HINT));
// speed + guard with injected scheduler: rAF never fires => fallback still reloads fast
{
  let reloads = 0; const timers: Array<{ fn: () => void; ms: number }> = [];
  const sched = { raf: (_fn: () => void) => 0, setTimeout: (fn: () => void, ms: number) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout: () => {} };
  const t0 = Date.now();
  check('first press accepted', (refresh as any).refreshNow({ reload: () => { reloads++; } }, sched) === true);
  check('second press ignored while in flight (single press)', (refresh as any).refreshNow({ reload: () => { reloads++; } }, sched) === false);
  const fallback = timers.find((t) => t.ms <= 150);
  check('fallback timer <=150ms exists (rAF stall cannot hang guard)', !!fallback, JSON.stringify(timers.map((t) => t.ms)));
  fallback?.fn();
  check('reload fired via fallback, once', reloads === 1);
  check('refresh decision is fast (<50ms sync work)', Date.now() - t0 < 50, `${Date.now() - t0}ms`);
  // guard resets after its window so a later tap works if page stayed
  const reset = timers.find((t) => t.ms >= 1000);
  check('guard auto-reset timer exists', !!reset);
  reset?.fn();
  check('after reset, press works again (guard never hangs forever)',
    (refresh as any).refreshNow({ reload: () => { reloads++; } }, sched) === true);
  timers.filter((t) => t.ms <= 150).at(-1)?.fn();
  check('second reload fired', reloads === 2);
  (refresh as any).resetRefreshGuard?.();
}
// reload throwing must not wedge the guard
{
  const timers: Array<{ fn: () => void; ms: number }> = [];
  const sched = { raf: (fn: () => void) => { fn(); return 0; }, setTimeout: (fn: () => void, ms: number) => { timers.push({ fn, ms }); return 1; }, clearTimeout: () => {} };
  (refresh as any).refreshNow({ reload: () => { throw new Error('blocked'); } }, sched);
  let ok = false;
  (refresh as any).refreshNow({ reload: () => { ok = true; } }, sched);
  check('reload throw resets guard immediately', ok === true);
  (refresh as any).resetRefreshGuard?.();
}
// real-timer speed: press -> reload well under the old hold
{
  const t0 = Date.now();
  let elapsed = -1;
  (refresh as any).refreshNow({ reload: () => { elapsed = Date.now() - t0; } });
  await new Promise((r) => setTimeout(r, 250));
  check('real press->reload < 150ms (no artificial hold)', elapsed >= 0 && elapsed < 150, `${elapsed}ms`);
  console.log(`INFO  press->reload measured ${elapsed}ms`);
  (refresh as any).resetRefreshGuard?.();
}
const btn = read('src/components/LoadingRefreshButton.tsx');
check('button moderate size, small spinner, instant dark on press',
  btn.includes('px-4 py-2') && btn.includes('text-sm') && /width: 14|h-3\.5/.test(btn)
  && btn.includes("btn.style.background = '#5C3D10'") && /onTouchStart|onPointerDown/.test(btn));
check('button at bottom of loading card + boot fallback bottom',
  entry.lastIndexOf('LoadingRefreshButton') > entry.indexOf('loading-tip')
  && /margin-top:auto/.test(html));

// --- real tip + kingdom message, no technical words on boot screen ---
const bootScreen = read('src/components/BootFirstScreen.tsx');
check('boot screen is a kingdom message, no technical words',
  bootScreen.includes('مملكتك') && !/تحميل|إعدادات|خادم|متصفح|كاش|texture|loading/i.test(bootScreen.replace(/LoadingRefreshButton|loading-tip/g, '')));
check('boot screen shows real smart tip + exact progress + refresh',
  bootScreen.includes('tip') && /أنجزنا/.test(bootScreen) && bootScreen.includes('LoadingRefreshButton'));
const snap = { hasSave: true, hasShop: false, hasClinic: true, hasFarm: true, hasSea: false, population: 20, satisfaction: 70, gold: 500, hunger: false };
check('tip applicable to real kingdom (no-shop tip possible, clinic-build impossible)',
  boot.applicableLoadingTips(snap).some((t) => t.id === 'build-shop')
  && !boot.applicableLoadingTips(snap).some((t) => t.id === 'build-clinic'));

// --- independent version ---
check('version checkpoint V3.94+ stamped', /GAME_VERSION = 'V3\.(9[4-9]|\d{3,})'/.test(read('src/game/updateGuard.ts')) && /إصدار V3\.(9[4-9]|\d{3,})/.test(html));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
