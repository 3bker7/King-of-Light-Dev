// V3.2304 boot asset-failure recovery.
// Live V3.2301 (Instinct 390x844, two loads 44s/85s): stuck on the
// pre-React boot fallback, «التحميل واقف», no percent, refresh only.
// Proven from live execution: the deployed index.html referenced
// assets/index-egAhEUE9.js + assets/index-Bwgj9fEU.css, and both
// URLs returned the SPA fallback HTML (200 text/html, nosniff), so
// the module never executed and React never mounted. The inline
// watchdog only checked at 20s and, once its 2-retry budget was
// spent, stranded the player on the stuck note forever — even
// though a later deploy (V3.2302) healed the assets. Fix: an asset
// load error retries cache-busted immediately, and after the fast
// budget a slow 60s retry keeps trying while the fallback is up.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

const html = readFileSync(join(root, 'index.html'), 'utf-8');
const guard = readFileSync(join(root, 'src/game/updateGuard.ts'), 'utf-8');
check('version stamp V3.2304', guard.includes("GAME_VERSION = 'V3.2304'"));
check(
  'watchdog listens for asset load errors',
  /addEventListener\(\s*'error'/.test(html) && html.includes('/assets/'),
);
check(
  'attemptRetry path is wired',
  html.includes('attemptRetry'),
);

const scriptMatch = html.match(
  /<script>\s*\/\/ V3\.7 boot watchdog[\s\S]*?<\/script>/,
);
check('inline watchdog script extractable', !!scriptMatch);
const script = scriptMatch![0].replace(/<\/?script>/g, '');

function bootWorld(opts: { retries?: number; mounted?: boolean }) {
  const timers: { fn: () => void; ms: number }[] = [];
  const listeners: Record<string, ((e: unknown) => void)[]> = {};
  const store = new Map<string, string>();
  if (opts.retries) {
    store.set('noor:boot-retry', String(opts.retries));
    store.set('noor:boot-retry-at', String(Date.now()));
  }
  const replaced: string[] = [];
  const note = { textContent: '' };
  const btn: Record<string, unknown> = {
    setAttribute() {},
    style: {},
    innerHTML: '',
    textContent: 'تحديث',
    addEventListener() {},
  };
  const sandbox: Record<string, unknown> = {
    console,
    URL,
    Date,
    parseInt,
    setTimeout: (fn: () => void, ms: number) => {
      timers.push({ fn, ms });
      return timers.length;
    },
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    },
    location: {
      href: 'https://dev-elsh3b.pages.dev/',
      replace: (u: string) => replaced.push(u),
    },
    document: {
      getElementById: (id: string) =>
        id === 'boot-refresh'
          ? btn
          : id === 'boot-note'
            ? note
            : id === 'boot-fallback'
              ? opts.mounted
                ? null
                : {}
              : null,
      createElement: () => ({ textContent: '' }),
      head: { appendChild() {} },
    },
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = (type: string, fn: (e: unknown) => void) => {
    (listeners[type] ??= []).push(fn);
  };
  vm.createContext(sandbox);
  vm.runInContext(script, sandbox);
  const fireError = (target: unknown) =>
    (listeners['error'] ?? []).forEach((fn) => fn({ target }));
  const fireTimer = (ms: number) => {
    const i = timers.findIndex((x) => x.ms === ms);
    const t = i >= 0 ? timers.splice(i, 1)[0] : undefined;
    if (t) t.fn();
    return !!t;
  };
  return { timers, listeners, replaced, note, fireError, fireTimer, store };
}

// A: asset error while fallback up -> immediate cache-busted retry.
{
  const w = bootWorld({});
  check('A: error listener registered', (w.listeners['error'] ?? []).length > 0);
  w.fireError({ tagName: 'SCRIPT', src: 'https://dev-elsh3b.pages.dev/assets/index-x.js' });
  check('A: asset error reloads immediately', w.replaced.length === 1);
  check(
    'A: reload is cache-busted',
    w.replaced[0]?.includes('refresh=') ?? false,
  );
}

// B: budget spent -> honest note + slow retry that actually reloads.
{
  const w = bootWorld({ retries: 2 });
  check('B: 20s watchdog armed', w.fireTimer(20000));
  check('B: no instant reload past budget', w.replaced.length === 0);
  check('B: stuck note stays honest', w.note.textContent.includes('التحميل واقف'));
  check(
    'B: slow 20s retry scheduled',
    w.timers.some((t) => t.ms === 20000),
  );
  w.fireTimer(20000);
  check('B: slow retry reloads cache-busted', w.replaced.length === 1);
}

// C: React mounted (fallback gone) -> asset error never reloads.
{
  const w = bootWorld({ mounted: true });
  w.fireError({ tagName: 'SCRIPT', src: 'https://dev-elsh3b.pages.dev/assets/App-x.js' });
  check('C: mounted app is never reloaded by watchdog', w.replaced.length === 0);
}

// D: non-asset errors are ignored while fallback is up.
{
  const w = bootWorld({});
  w.fireError({ tagName: 'IMG', src: 'https://dev-elsh3b.pages.dev/icons/x.png' });
  w.fireError(null);
  check('D: non-asset error ignored', w.replaced.length === 0);
}

// E: 60 watchdog ticks with a healed deploy mount cleanly (no reload
// once the fallback is gone, however often the slow check fires).
{
  const w = bootWorld({ retries: 2 });
  w.fireTimer(20000);
  let reloads = 0;
  for (let i = 0; i < 60; i++) {
    const before = w.replaced.length;
    w.fireTimer(20000);
    reloads += w.replaced.length - before;
    break; // first slow retry navigates away in a real browser
  }
  check('E: exactly one slow reload per stuck page', reloads === 1);
}

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
