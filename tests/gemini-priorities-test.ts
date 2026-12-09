// No-repeat gate for Gemini/playtest priorities (2026-12-09): narrow
// viewport clipping, one live clock/FPS truth, labelled land cost,
// non-stale advisor, no self-neighbour/embassy, richer wilderness.
import { readFileSync } from 'node:fs';
import { advanceClock, minuteOfDayOf, sanitizeClockOnHydrate } from '../src/game/clock';
import { createFpsSampler } from '../src/game/fpsSampler';
import { filterStaleAdvisorLines } from '../src/game/advisor';
import { selectNearestKingdoms } from '../src/net/worldMap';
import type { BriefLine, Cube } from '../src/game/types';
import type { WorldKingdom } from '../src/net/worldTypes';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Narrow viewport: safe-area + dynamic viewport bounds, no fixed overflow.
const fullscreen = src('src/components/FullscreenControls.tsx');
check('bottom-right chip is safe-area bounded',
  fullscreen.includes('env(safe-area-inset-right)') &&
  fullscreen.includes('100dvw') &&
  fullscreen.includes('box-border'));
const topbar = src('src/components/TopBar.tsx');
check('top bar cannot overflow horizontally',
  topbar.includes('min-w-0 max-w-full overflow-x-clip'));
check('developer controls leave crowded lg header',
  topbar.includes('hidden xl:flex items-center gap-1 shrink-0') &&
  topbar.includes('xl:hidden fixed'));

// One clock: stale secondsOfDay cannot disagree with elapsed total.
const hydrated = sanitizeClockOnHydrate({ secondsOfDay: 0, totalGameSeconds: 3600 });
check('hydrate derives 09:00 from elapsed total', hydrated.secondsOfDay === 9 * 3600);
check('minute reader uses same invariant',
  minuteOfDayOf({ secondsOfDay: 0, totalGameSeconds: 3600 }) === 9 * 60);
const advanced = advanceClock({ secondsOfDay: 0, totalGameSeconds: 3600 }, 1).clock;
check('advance preserves clock invariant',
  advanced.secondsOfDay === (8 * 3600 + advanced.totalGameSeconds) % 86400);

// FPS: a 5s rAF suspension must not publish a fake 1 FPS sample.
{
  const samples: number[] = [];
  let cb: ((t: number) => void) | null = null;
  const sampler = createFpsSampler({
    windowMs: 500,
    now: () => 0,
    requestFrame: (fn) => { cb = fn; return 1; },
    cancelFrame: () => {},
    onSample: (s) => samples.push(s.fps),
  });
  sampler.start();
  for (let t = 0; t <= 520; t += 16.7) cb?.(t);
  cb?.(5500); // tab/modal suspension gap
  for (let t = 5516.7; t <= 6100; t += 16.7) cb?.(t);
  sampler.stop();
  check('FPS suspension gap creates no 1 FPS lie',
    samples.length >= 2 && samples.every((fps) => fps >= 50 && fps <= 120),
    samples.join(','));
}

// Land badge: explicitly land, affordability follows live gold.
const textures = src('src/world3d/textures.ts');
const engine = src('src/world3d/WorldEngine.ts');
check('land tag says land and marks unaffordable',
  textures.includes('أرض ${price}') && textures.includes('if (!affordable)'));
check('land affordability uses live gold',
  engine.includes('gold >= price') &&
  engine.includes('lastLandAffordabilitySignature'));

// Advisor: stored warning disappears once farm/well actually exist.
{
  const cubes = [
    { id: 1, owner: 'player', themeId: 'farm', secondThemeId: null },
    { id: 2, owner: 'player', themeId: 'well', secondThemeId: null },
  ] as unknown as Cube[];
  const lines = [
    { textAr: 'لا مصدر طعام بعد', kind: 'warning' },
    { textAr: 'ابنِ بئراً للماء', kind: 'warning' },
    { textAr: 'الخزينة مستقرة', kind: 'info' },
  ] as unknown as BriefLine[];
  const live = filterStaleAdvisorLines(lines, cubes, 5, []);
  check('stale advisor warnings filtered live',
    live.length === 1 && live[0].textAr.includes('الخزينة'),
    live.map((l) => l.textAr).join(' | '));
}

// Map: self and same-position duplicate are never neighbours.
{
  const mk = (uid: string, wx: number, wy: number): WorldKingdom => ({
    uid, nameAr: uid, rulerName: uid, wx, wy,
    reputation: 50, population: 5, provincesCount: 1,
    goldBand: 'mid', updatedAt: 1,
  });
  const nearest = selectNearestKingdoms(
    [mk('me', 10, 10), mk('duplicate-me', 10, 10), mk('other', 11, 10)],
    { wx: 10, wy: 10 }, 10, 'me'
  );
  check('nearest excludes self and duplicate position',
    nearest.length === 1 && nearest[0].uid === 'other');
  check('self embassy road filtered',
    src('src/components/WorldMapOverlay.tsx').includes('a.hostUid !== a.guestUid'));
}

// Visuals: richer terrain + denser instanced wilderness, same draw calls.
check('outer terrain is not pale',
  engine.includes('0xb9925e') && engine.includes('0x8f6f42'));
check('wilderness ring denser via instancing',
  src('src/world3d/wilderness.ts').includes('i < 84'));

console.log(`gemini-priorities: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
