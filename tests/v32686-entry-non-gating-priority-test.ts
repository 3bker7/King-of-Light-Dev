// V3.2686 — entry performance: non-gating work
// must not compete with the gate, and boot timing
// must not misread late success as gate wait.
// Instinct live baseline V3.2683/V3.2684: entry
// button 1108-3824ms while auth completed later
// (6921/8669ms), fonts table 6-7ms while the
// external css2 Cairo request took 1107-1173ms,
// terrain-patterns.jpg 1654ms cold, long tasks
// 75-78% of cold entry. Source: css2 is a preload
// (non-blocking, display=swap) and the three
// texture preloads are optional units, yet both
// fetched at default priority beside App/world/
// auth; the timing recorder replaced a timeout's
// end/duration with the late genuine success, so
// 8.7s read as player wait although the auth cap
// opened its gate at 2.5s and guest entry needs
// only save+world. Fix smallest: css2 preload and
// texture preload images fetch at low priority
// (textures also decode async), and timing rows
// keep firstSettleMs/firstDurationMs (gate wait)
// beside lateReadyMs/lateReadyDurationMs (genuine
// completion), durationMs unchanged for compat.
// No cap, percent, identity, save, economy, font
// family/weight, texture file or face-text change.
import { readFileSync } from 'node:fs';
import * as boot from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2686', num(GAME_VERSION) >= 2686,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32686-entry-non-gating-priority-test.ts'"));

// Timing truth: timeout then late ready.
{
  let now = 1000;
  const rec = boot.createBootTimingRecorder(() => now);
  rec.start('auth');
  now = 3500; // 2.5s cap opens the gate
  rec.settle('auth', 'timeout');
  let row: any = rec.snapshot().find((x) => x.id === 'auth');
  ok('timeout keeps first settle as gate wait',
    row.firstOutcome === 'timeout'
      && row.firstSettleMs === 3500
      && row.firstDurationMs === 2500
      && row.lateReadyMs === null,
    JSON.stringify(row));
  now = 9669; // genuine success 8669ms after start
  rec.settle('auth', 'ready');
  row = rec.snapshot().find((x) => x.id === 'auth');
  ok('late ready is separate, first settle never rewritten',
    row.outcome === 'ready' && row.firstOutcome === 'timeout'
      && row.firstSettleMs === 3500
      && row.firstDurationMs === 2500
      && row.lateReadyMs === 9669
      && row.lateReadyDurationMs === 8669
      && row.endMs === 9669 && row.durationMs === 8669,
    JSON.stringify(row));

  now = 10000;
  rec.start('fonts');
  now = 10006;
  rec.settle('fonts', 'ready');
  row = rec.snapshot().find((x) => x.id === 'fonts');
  ok('ready first: first settle is the ready, no late row',
    row.firstOutcome === 'ready'
      && row.firstSettleMs === 10006
      && row.firstDurationMs === 6
      && row.lateReadyMs === null
      && row.lateReadyDurationMs === null,
    JSON.stringify(row));

  now = 11000;
  rec.start('tex-terrain');
  now = 11500;
  rec.settle('tex-terrain', 'failed');
  now = 15000;
  rec.settle('tex-terrain', 'ready');
  row = rec.snapshot().find((x) => x.id === 'tex-terrain');
  ok('failed then late texture ready keeps both stamps',
    row.firstOutcome === 'failed'
      && row.firstDurationMs === 500
      && row.lateReadyDurationMs === 4000,
    JSON.stringify(row));

  const pending: any = rec.snapshot().find((x) => x.id === 'world');
  ok('pending row carries null first/late stamps',
    pending.firstSettleMs === null
      && pending.firstDurationMs === null
      && pending.lateReadyMs === null
      && pending.lateReadyDurationMs === null,
    JSON.stringify(pending));
}

// Texture preloads: low fetch priority, async decode,
// set before src so the browser sees them at fetch start.
{
  const made: any[] = [];
  class FakeImage {
    onload: any = null;
    onerror: any = null;
    fetchPriority = '';
    decoding = '';
    private _src = '';
    set src(v: string) {
      this._src = v;
      made.push({
        src: v,
        fetchPriority: this.fetchPriority,
        decoding: this.decoding,
      });
      queueMicrotask(() => this.onload?.());
    }
    get src() { return this._src; }
  }
  const done = await boot.preloadTextureUnit(
    '/textures/terrain-patterns.jpg', FakeImage as never, 4000);
  ok('texture preload still resolves on real load', done === true);
  ok('texture preload fetches low priority, decodes async',
    made.length === 1
      && made[0].fetchPriority === 'low'
      && made[0].decoding === 'async',
    JSON.stringify(made));
}

// Font stylesheet: still Cairo 600/700/800 swap,
// still non-blocking preload, now low priority so
// it cannot outrank App/world/auth on cold entry.
{
  const html = readFileSync('index.html', 'utf8');
  const at = html.indexOf('fonts.googleapis.com/css2');
  const tag = at >= 0 ? html.slice(Math.max(0, at - 200), at + 300) : '';
  ok('css2 Cairo preload is low priority, swap kept',
    tag.includes('rel="preload"')
      && tag.includes('fetchpriority="low"')
      && tag.includes('family=Cairo:wght@600;700;800')
      && tag.includes('display=swap'),
    tag.replace(/\s+/g, ' '));
  ok('font preconnects kept',
    html.includes('rel="preconnect" href="https://fonts.googleapis.com"')
      && html.includes('rel="preconnect" href="https://fonts.gstatic.com"'));
}

// Caps and gate law untouched.
ok('caps unchanged auth/world 2500 fonts 1200',
  boot.BOOT_STEP_CAPS_MS.auth === 2500
    && boot.BOOT_STEP_CAPS_MS.world === 2500
    && boot.BOOT_STEP_CAPS_MS.fonts === 1200);
ok('entry gate still save+world only',
  boot.isEntryReady({
    fonts: false, save: true, world: true,
    auth: false, page: false, settings: false,
  } as never) === true
    && boot.isEntryReady({
      fonts: true, save: true, world: false,
      auth: true, page: true, settings: true,
    } as never) === false);

// 60-tick sim sanity, same shape as neighbours.
{
  let sim: any = createFreshGameState(1_700_000_000_000, 4242);
  for (let i = 0; i < 60; i++)
    sim = gameReducer(sim, { type: 'TICK' } as any);
  ok('60 tick simulation sound',
    Number.isFinite(sim.gold) && sim.population >= 0,
    `gold=${sim.gold} pop=${sim.population}`);
}

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
