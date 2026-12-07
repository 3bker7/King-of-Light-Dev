// Fullscreen / browser-UI defect probe (defect 4 of 4, 2026-12-07).
// Run: bun tests/fullscreen-mobile-test.ts   (from the worktree root)
//
// Contract under test — a REJECTED or never-entered request is a visible
// failure state, never a pass; sign-in taps do not consume the gesture;
// rejection/exit leave a deliberate retry path (Settings / retry chip);
// iPhone-class unsupported environments are named honestly; the PWA
// manifest + Apple meta route exists in the shipped files.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ` — ${extra}` : ''}`);
  if (cond) pass += 1;
  else fail += 1;
};
const tick = (ms = 10) => new Promise((r) => setTimeout(r, ms));

class FakeTarget {
  listeners = new Map<string, Set<(e?: unknown) => void>>();
  addEventListener(t: string, fn: (e?: unknown) => void) {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)!.add(fn);
  }
  removeEventListener(t: string, fn: (e?: unknown) => void) {
    this.listeners.get(t)?.delete(fn);
  }
  fire(t: string, e?: unknown) {
    for (const fn of [...(this.listeners.get(t) ?? [])]) fn(e);
  }
  count(t: string) {
    return this.listeners.get(t)?.size ?? 0;
  }
}

let mod: Record<string, unknown> | null = null;
try {
  mod = (await import('../src/components/fullscreen')) as Record<
    string,
    unknown
  >;
} catch {
  mod = null;
}
check('module: src/components/fullscreen exists', mod !== null);

if (mod) {
  const create = mod.createFullscreenController as (deps: unknown) => {
    getSnapshot: () => { status: string; error: string | null; attempts: number };
    request: () => Promise<{ status: string; error: string | null }>;
    exit: () => Promise<{ status: string }>;
    toggle: () => Promise<{ status: string }>;
    subscribe: (cb: (s: { status: string }) => void) => () => void;
  };
  const install = mod.installFirstTapFullscreen as (deps: unknown) => () => void;
  check('module: controller + installer exported', typeof create === 'function' && typeof install === 'function');

  const fakeDoc = (el: Record<string, unknown>) => {
    const doc = new FakeTarget() as FakeTarget & Record<string, unknown>;
    doc.documentElement = el;
    doc.fullscreenElement = null;
    doc.webkitFullscreenElement = null;
    doc.fullscreenEnabled = true;
    doc.exitFullscreen = () => {
      doc.fullscreenElement = null;
      doc.fire('fullscreenchange');
      return Promise.resolve();
    };
    return doc;
  };

  // 1. Happy path: standard API, navigationUI hide requested, active only
  //    when the element really is fullscreen.
  {
    let seenOpts: unknown = 'unset';
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = (
      opts?: unknown,
    ) => {
      seenOpts = opts;
      doc.fullscreenElement = doc.documentElement;
      doc.fire('fullscreenchange');
      return Promise.resolve();
    };
    const c = create({ doc });
    const snap = await c.request();
    check('happy: status active after real entry', snap.status === 'active');
    check(
      'happy: navigationUI hide requested',
      JSON.stringify(seenOpts) === JSON.stringify({ navigationUI: 'hide' }),
      JSON.stringify(seenOpts),
    );
    const out = await c.toggle();
    check('happy: toggle exits to exited state', out.status === 'exited');
  }

  // 2. Rejection is FAILURE, visible, and retryable — never a pass.
  {
    let calls = 0;
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      const err = new Error('gesture required');
      err.name = 'TypeError';
      return Promise.reject(err);
    };
    const c = create({ doc });
    const snap = await c.request();
    check('reject: status is rejected (not active/idle)', snap.status === 'rejected');
    check('reject: error is recorded visibly', !!snap.error && snap.error.includes('TypeError'));
    check('reject: plain retry after options refusal attempted', calls === 2, `calls=${calls}`);
    // Retry after fixing the fake (deliberate Settings/chip tap).
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      doc.fullscreenElement = doc.documentElement;
      doc.fire('fullscreenchange');
      return Promise.resolve();
    };
    const snap2 = await c.request();
    check('reject: deliberate retry can succeed', snap2.status === 'active');
  }

  // 3. Resolved promise but never entered (immediate exit / fake success)
  //    must not count as active.
  {
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () =>
      Promise.resolve();
    const c = create({ doc, enterTimeoutMs: 30 });
    const snap = await c.request();
    check('never-entered: resolved-but-absent is rejected', snap.status === 'rejected');
  }

  // 4. Webkit variant (iPad Safari class).
  {
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).webkitRequestFullscreen =
      () => {
        doc.webkitFullscreenElement = doc.documentElement;
        doc.fire('webkitfullscreenchange');
      };
    const c = create({ doc });
    const snap = await c.request();
    check('webkit: prefixed variant enters', snap.status === 'active');
  }

  // 5. Unsupported (iPhone Safari class): named, no throw, no fake success.
  {
    const doc = fakeDoc({});
    const c = create({ doc });
    check('unsupported: initial status unsupported', c.getSnapshot().status === 'unsupported');
    const snap = await c.request();
    check('unsupported: request stays unsupported', snap.status === 'unsupported');
  }

  // 6. Standalone (home-screen app): already chrome-free, no request made.
  {
    let calls = 0;
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      return Promise.resolve();
    };
    const c = create({ doc, isStandalone: () => true });
    const snap = await c.request();
    check('standalone: status standalone, API untouched', snap.status === 'standalone' && calls === 0);
  }

  // 7. Manual exit: state becomes exited; installer never auto re-requests.
  {
    let calls = 0;
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      doc.fullscreenElement = doc.documentElement;
      doc.fire('fullscreenchange');
      return Promise.resolve();
    };
    const c = create({ doc });
    const target = new FakeTarget();
    install({ target, controller: c });
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    check('gesture: first qualifying click requests once', calls === 1 && c.getSnapshot().status === 'active');
    doc.fullscreenElement = null;
    doc.fire('fullscreenchange');
    check('exit: manual exit recorded as exited', c.getSnapshot().status === 'exited');
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    check('exit: later clicks do NOT auto re-request (no fight)', calls === 1);
  }

  // 8. Sign-in tap must not consume the gesture; rejection retries on the
  //    next qualifying click, capped.
  {
    let calls = 0;
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      return Promise.reject(new Error('refused'));
    };
    const c = create({ doc });
    const target = new FakeTarget();
    install({ target, controller: c, maxAutoAttempts: 2 });
    const signInTarget = {
      closest: (sel: string) => (sel.includes('data-no-fullscreen') ? {} : null),
      tagName: 'BUTTON',
    };
    target.fire('click', { target: signInTarget });
    await tick();
    check('sign-in: auth tap does not consume/request', calls === 0);
    target.fire('pointerdown', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    check('gesture: pointerdown alone does not request (click is the qualifier)', calls === 0);
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    const afterFirst = calls;
    check('retry: rejected first attempt leaves visible rejected state', c.getSnapshot().status === 'rejected' && afterFirst >= 1);
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    check('retry: next qualifying click retries', calls > afterFirst);
    const capped = calls;
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    target.fire('click', { target: { closest: () => null, tagName: 'DIV' } });
    await tick();
    check('retry: auto attempts capped (no nagging loop)', calls === capped, `calls=${calls}`);
  }

  // 8b. B1 (senior review): dismissing the retry chip must not bubble
  //     into the window installer and spend another automatic attempt.
  //     Simulates the real order — React dismiss handler first, then the
  //     click bubbles to the installer — with the chip target's exclusion
  //     derived from the shipped FullscreenControls source, so this fails
  //     on c3d9142 (unmarked chip) and passes only when marked.
  {
    const controlsSrc = readFileSync(
      join(root, 'src/components/FullscreenControls.tsx'),
      'utf8',
    );
    const chipSrc = controlsSrc.slice(
      controlsSrc.indexOf('FullscreenRetryChip'),
    );
    const chipMarked = chipSrc.includes('data-no-fullscreen');
    const chipStops = chipSrc.includes('stopPropagation');
    check('B1: chip marked data-no-fullscreen in source', chipMarked);
    check('B1: chip stops click propagation in source', chipStops);
    const settingsSrc = controlsSrc.slice(
      0,
      controlsSrc.indexOf('FullscreenRetryChip'),
    );
    check(
      'B1: Settings row controls marked data-no-fullscreen',
      settingsSrc.includes('data-no-fullscreen'),
    );

    let calls = 0;
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      return Promise.reject(new Error('refused'));
    };
    const c = create({ doc });
    const target = new FakeTarget();
    install({ target, controller: c });
    const plain = { closest: () => null, tagName: 'DIV' };
    target.fire('click', { target: plain });
    await tick();
    const attemptsBefore = c.getSnapshot().attempts;
    const callsBefore = calls;
    check(
      'B1 setup: rejected with chip eligible',
      c.getSnapshot().status === 'rejected' && attemptsBefore === 1,
      `attempts=${attemptsBefore}`,
    );
    // React handler runs first: dismissedFor = attempts.
    let dismissedFor = -1;
    dismissedFor = c.getSnapshot().attempts;
    // Then the click bubbles to the window installer. The X target is
    // excluded only if the shipped chip really carries the mark (and in
    // the real app stopPropagation keeps it from arriving at all; here we
    // still deliver it, proving the mark alone also protects).
    const chipTarget = {
      closest: (sel: string) =>
        chipMarked && sel.includes('data-no-fullscreen') ? {} : null,
      tagName: 'BUTTON',
    };
    target.fire('click', { target: chipTarget });
    await tick();
    check(
      'B1: dismiss bubble spends no attempt / no API call',
      c.getSnapshot().attempts === attemptsBefore && calls === callsBefore,
      `attempts=${c.getSnapshot().attempts} calls=${calls}`,
    );
    check(
      'B1: chip stays dismissed after dismiss click',
      dismissedFor === c.getSnapshot().attempts &&
        c.getSnapshot().status === 'rejected',
    );
  }

  // 8c. B4 (senior review): entered-then-manually-exited before the
  //     request promise settles must end `exited`, never overwritten to
  //     `rejected` (which would show the chip and re-arm auto-retry).
  for (const settle of ['resolve', 'reject'] as const) {
    let calls = 0;
    const settleBox: { fn: (() => void) | null } = { fn: null };
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
      calls += 1;
      return new Promise((resolve, reject) => {
        settleBox.fn =
          settle === 'resolve'
            ? () => resolve(undefined)
            : () => reject(new Error('late refusal'));
      });
    };
    const c = create({ doc, enterTimeoutMs: 30 });
    const target = new FakeTarget();
    install({ target, controller: c });
    const plain = { closest: () => null, tagName: 'DIV' };
    target.fire('click', { target: plain });
    await tick(0);
    // Document enters, player exits manually, THEN the promise settles.
    doc.fullscreenElement = doc.documentElement;
    doc.fire('fullscreenchange');
    doc.fullscreenElement = null;
    doc.fire('fullscreenchange');
    // Settle repeatedly: a rejection triggers the plain-form retry inside
    // the same attempt, whose promise must settle too.
    for (let i = 0; i < 3; i++) {
      settleBox.fn?.();
      await tick(0);
    }
    await tick(60);
    check(
      `B4 race (${settle}): entered-then-exited ends exited, not rejected`,
      c.getSnapshot().status === 'exited',
      `status=${c.getSnapshot().status}`,
    );
    // Delta review B4 reject path: no plain-form retry may be issued
    // after the manual exit — total API calls during the race is 1 in
    // both settle modes (reject previously fired a second request).
    check(
      `B4 race (${settle}): total API calls during race === 1 (no retry after manual exit)`,
      calls === 1,
      `calls=${calls}`,
    );
    const callsAfterRace = calls;
    target.fire('click', { target: plain });
    await tick();
    check(
      `B4 race (${settle}): installer does not auto-retry after manual exit`,
      calls === callsAfterRace,
      `calls=${calls}`,
    );
  }

  // 8d. B4 related: entry slower than the wait timeout reports rejected
  //     first, then the late change event self-heals to active.
  {
    const doc = fakeDoc({});
    (doc.documentElement as Record<string, unknown>).requestFullscreen = () =>
      Promise.resolve();
    const c = create({ doc, enterTimeoutMs: 20 });
    const snap = await c.request();
    check('B4 slow-entry: timeout first reports rejected', snap.status === 'rejected');
    doc.fullscreenElement = doc.documentElement;
    doc.fire('fullscreenchange');
    check(
      'B4 slow-entry: late change event self-heals to active',
      c.getSnapshot().status === 'active',
    );
  }
}

// 9. Shipped-file surface: manifest, icons, meta, Settings, wiring.
{
  const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
  check('index: manifest linked', indexHtml.includes('rel="manifest"'));
  check('index: theme-color meta', indexHtml.includes('name="theme-color"'));
  check('index: apple standalone meta', indexHtml.includes('apple-mobile-web-app-capable'));
  check('index: apple touch icon', indexHtml.includes('apple-touch-icon'));
  check(
    'index: viewport-fit deliberately absent (header safe-area audit)',
    !indexHtml.includes('viewport-fit'),
  );
  const manifestPath = join(root, 'public/manifest.webmanifest');
  check('manifest: file exists', existsSync(manifestPath));
  if (existsSync(manifestPath)) {
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
    check('manifest: display fullscreen w/ standalone fallback chain', m.display === 'fullscreen');
    check('manifest: name + short_name + lang/dir', !!m.name && !!m.short_name && m.lang === 'ar' && m.dir === 'rtl');
    check('manifest: theme/background colors', !!m.theme_color && !!m.background_color);
    const sizes = (m.icons ?? []).map((i: { sizes: string }) => i.sizes);
    check('manifest: 192 + 512 icons', sizes.includes('192x192') && sizes.includes('512x512'), sizes.join(','));
    check(
      'manifest: maskable icon present',
      (m.icons ?? []).some((i: { purpose?: string }) => (i.purpose ?? '').includes('maskable')),
    );
    for (const icon of m.icons ?? []) {
      check(`manifest: icon file shipped ${icon.src}`, existsSync(join(root, 'public', icon.src.replace(/^\//, ''))));
    }
  }
  const modals = readFileSync(join(root, 'src/components/Modals.tsx'), 'utf8');
  check('settings: fullscreen row wired in SettingsModal', modals.includes('FullscreenSettingsRow'));
  const entry = readFileSync(join(root, 'src/components/EntryExperience.tsx'), 'utf8');
  check('entry: sign-in buttons marked data-no-fullscreen', entry.includes('data-no-fullscreen'));
  check('entry: installer wired', entry.includes('installFirstTapFullscreen'));
  const app = readFileSync(join(root, 'src/App.tsx'), 'utf8');
  check('app: retry chip mounted', app.includes('FullscreenRetryChip'));
  const controlsPath = join(root, 'src/components/FullscreenControls.tsx');
  check('controls: component file exists', existsSync(controlsPath));
  if (existsSync(controlsPath)) {
    const controls = readFileSync(controlsPath, 'utf8');
    check('controls: honest iPhone/home-screen route text', controls.includes('الشاشة الرئيسية'));
    check('controls: retry affordance present', controls.includes('إعادة المحاولة') || controls.includes('تفعيل ملء الشاشة'));
  }
}

// 10. B2 (senior review): chip geometry vs the combined elements —
//     developer chip (left-2 bottom-[92px] z-30, ~110x36 per review),
//     56px mobile dock, Inspector sheet (bottom-[62px] inset-x-2 z-30),
//     mobile build sheet (bottom-[56px] z-30). Geometry constants are
//     parsed from the shipped class strings, not restated: on c3d9142
//     (bottom-24 centred z-40, no width cap, ~340px wide per review)
//     these checks fail; the fix must parse and pass.
{
  const controls = readFileSync(
    join(root, 'src/components/FullscreenControls.tsx'),
    'utf8',
  );
  const chipSrc = controls.slice(controls.indexOf('FullscreenRetryChip'));
  const chipClass =
    chipSrc.match(/className="([^"]*fixed[^"]*)"/)?.[1] ?? '';
  const topBar = readFileSync(join(root, 'src/components/TopBar.tsx'), 'utf8');
  const devClass =
    topBar.match(/className="([^"]*bottom-\[92px\][^"]*)"/)?.[1] ?? '';
  const inspector = readFileSync(
    join(root, 'src/components/Inspector.tsx'),
    'utf8',
  );
  const inspectorClass =
    inspector.match(/className="([^"]*bottom-\[62px\][^"]*)"/)?.[1] ?? '';
  const buildDock = readFileSync(
    join(root, 'src/components/BuildDock.tsx'),
    'utf8',
  );
  const sheetClass =
    buildDock.match(/className="([^"]*bottom-\[56px\][^"]*)"/)?.[1] ?? '';
  const dockH = Number(buildDock.match(/h-\[(\d+)px\][^"]*z-30/)?.[1] ?? 56);
  const zOf = (cls: string) => Number(cls.match(/(?:^|\s)z-(\d+)/)?.[1] ?? -1);
  const devZ = zOf(devClass);
  const inspectorZ = zOf(inspectorClass);
  const sheetZ = zOf(sheetClass);
  const chipZ = zOf(chipClass);
  check(
    'B2: anchor classes found (dev/inspector/sheet)',
    devZ === 30 && inspectorZ === 30 && sheetZ === 30 && dockH === 56,
    `devZ=${devZ} inspectorZ=${inspectorZ} sheetZ=${sheetZ} dockH=${dockH}`,
  );
  check(
    'B2: chip yields under dev chip + sheets (z below 30)',
    chipZ >= 0 && chipZ < devZ && chipZ < inspectorZ && chipZ < sheetZ,
    `chipZ=${chipZ}`,
  );
  // Chip box model parsed from its classes. Width cap form:
  // w-[min(<cap>px,calc(100vw-<reserve>px))]; unmarked/uncapped legacy
  // chip is modelled at the review's measured ~340px centred box.
  const capM = chipClass.match(
    /w-\[min\((\d+)px,calc\(100vw-(\d+)px\)\)\]/,
  );
  const rightM = chipClass.match(/(?:^|\s)right-(\d+)(?:\s|$)/);
  const bottomM =
    chipClass.match(/bottom-\[(\d+)px\]/) ??
    (chipClass.includes('bottom-24') ? [null, '96'] : null);
  const chipBottom = Number(bottomM?.[1] ?? -1);
  check(
    'B2: chip has parsed width cap + right anchor + wrap',
    !!capM && !!rightM && chipClass.includes('flex-wrap'),
    chipClass,
  );
  check(
    'B2: chip sits above the 56px dock',
    chipBottom >= dockH,
    `bottom=${chipBottom}`,
  );
  const viewports: Array<[string, number, number]> = [
    ['320 portrait', 320, 568],
    ['360 portrait', 360, 640],
    ['390 portrait', 390, 844],
    ['320 landscape', 568, 320],
    ['360 landscape', 640, 360],
    ['390 landscape', 844, 390],
    ['740 landscape', 740, 360],
  ];
  // Developer chip box (review-measured ~110x36 at left-2 bottom-[92px]).
  const dev = { x: 8, w: 110, bottom: 92, h: 36 };
  // Worst-case wrapped chip height: two 40px touch rows + gaps/padding.
  const chipH = 104;
  for (const [name, vw, vh] of viewports) {
    const w = capM
      ? Math.min(Number(capM[1]), vw - Number(capM[2]))
      : 340;
    const x = rightM ? vw - Number(rightM[1]) * 4 - w : (vw - w) / 2;
    const overlapsDev =
      x < dev.x + dev.w &&
      x + w > dev.x &&
      chipBottom < dev.bottom + dev.h &&
      chipBottom + chipH > dev.bottom;
    check(
      `B2 geometry ${name}: in-viewport, dev chip clear, readable width`,
      x >= 0 && x + w <= vw && !overlapsDev && w >= 160 &&
        chipBottom + chipH <= vh,
      `x=${x} w=${w} bottom=${chipBottom}`,
    );
  }
  check(
    'B2: touch targets >=40px (retry min-h-10, dismiss h-10 w-10)',
    chipSrc.includes('min-h-10') &&
      chipSrc.includes('h-10') &&
      chipSrc.includes('w-10'),
  );
  check(
    'B2: label readable (11px, allowed to wrap, not truncated)',
    chipSrc.includes('text-[11px]') && !chipSrc.includes('truncate'),
  );
}

// 11. B3 (senior review): EVERY auth / sign-out / mode control in src/
//     must carry data-no-fullscreen on its own JSX tag, so the all-session
//     installer can never fire concurrently with an auth popup/redirect,
//     a sign-out, a mode switch, or a destructive confirm. The scan
//     enumerates handler occurrences in onClick/onSubmit position across
//     all of src/ — not just EntryExperience.
{
  const SENSITIVE =
    /(handleGoogle|handleSignOut|handleSignOutClick|onSignInGoogle|onSignInEmail|onSignOut|setAuthMode|handleAuthSubmit|onDeveloperModeChange|onOpenAdminConsole|onRestoreGolden|onNewGame)/;
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(join(dir, e.name))
        : e.name.endsWith('.tsx')
          ? [join(dir, e.name)]
          : [],
    );
  let enumerated = 0;
  const unmarked: string[] = [];
  for (const file of walk(join(root, 'src'))) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/on(?:Click|Submit)=\{[^}]*\}/g)) {
      const handler = m[0].match(SENSITIVE)?.[1];
      if (!handler) continue;
      // The dev-chip menu toggle is a mode control too.
      enumerated += 1;
      const tagStart = Math.max(
        src.lastIndexOf('<button', m.index),
        src.lastIndexOf('<form', m.index),
      );
      const tag = src.slice(tagStart, m.index);
      if (!tag.includes('data-no-fullscreen')) {
        unmarked.push(
          `${file.replace(root + '/', '')}:${handler}@${src.slice(0, m.index).split('\n').length}`,
        );
      }
    }
    // Developer floating-chip menu toggle (mode entry below lg).
    const devToggle = src.match(
      /onClick=\{\(\) => setDevMenuOpen\(\(prev\) => !prev\)\}/,
    );
    if (devToggle?.index !== undefined) {
      enumerated += 1;
      const tagStart = src.lastIndexOf('<button', devToggle.index);
      if (!src.slice(tagStart, devToggle.index).includes('data-no-fullscreen')) {
        unmarked.push(
          `${file.replace(root + '/', '')}:devMenuToggle@${src.slice(0, devToggle.index).split('\n').length}`,
        );
      }
    }
  }
  check(
    'B3: sensitive-handler scan enumerates the full surface (>=18)',
    enumerated >= 18,
    `enumerated=${enumerated}`,
  );
  check(
    'B3: every auth/sign-out/mode/destructive control marked data-no-fullscreen',
    unmarked.length === 0,
    unmarked.join(' '),
  );
}

console.log(`\nfullscreen-mobile: ${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
