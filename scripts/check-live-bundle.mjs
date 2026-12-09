#!/usr/bin/env node
/**
 * No-repeat live-propagation gate (2026-12-09).
 *
 * Incident (twice): fixes were pushed to King-of-Light main, but
 * Cloudflare Pages kept serving an older bundle, so the owner's phone
 * tested stale code while reports sounded live. A push is NOT live
 * until the live page references the bundle built from that push.
 *
 * Usage (after every push, before claiming live/device closure):
 *   npm run build && npm run check:live
 *   node scripts/check-live-bundle.mjs [--url URL] [--timeout SECONDS]
 *                                      [--interval SECONDS] [--once]
 *                                      [--expected assets/index-XXXX.js]
 *
 * Expected bundle = the entry asset in dist/index.html (or --expected).
 * NOTE (2026-12-09): the content hash varies with the installer's
 * resolved dependency versions (local bun build index-D4gn8jDv.js vs
 * Cloudflare index-BoM4t2m6.js from the same source). If the live
 * bundle CHANGED from the stale one after a push, deployment worked;
 * verify with --expected <live bundle> and record it.
 * The live page is fetched cache-busted and polled until it references
 * the expected bundle or the timeout expires. Mismatch after timeout
 * exits 1 loudly: do not claim live, do not ask the owner to retest.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function extractBundles(html) {
  const found = new Set();
  for (const m of String(html).matchAll(/assets\/[A-Za-z0-9._-]+\.js/g)) found.add(m[0]);
  return [...found].sort();
}

export function entryBundle(html) {
  const bundles = extractBundles(html).filter((b) => /^assets\/index-[^/]+\.js$/.test(b));
  return bundles[0] ?? null;
}

export function bundlesMatch(expected, liveHtml) {
  return Boolean(expected) && extractBundles(liveHtml).includes(expected);
}

// Automatic post-push mode (owner ruling 2026-12-09: the Cloudflare
// check must run by itself after every push, not by manual claim).
// The push helper captures the live entry bundle BEFORE pushing, then
// polls until the live entry bundle CHANGES from that baseline. A
// changed bundle proves Cloudflare deployed the push even though the
// exact hash is installer-dependent (see note above).
export function bundleChanged(baseline, liveHtml) {
  const live = entryBundle(liveHtml);
  return Boolean(baseline) && Boolean(live) && live !== baseline;
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function main() {
  const url = arg('--url', process.env.LIVE_URL || 'https://nourelsh3b.pages.dev/');
  const timeoutMs = Number(arg('--timeout', '180')) * 1000;
  const intervalMs = Number(arg('--interval', '10')) * 1000;
  const once = process.argv.includes('--once');

  const changedFrom = arg('--changed-from', null);
  let expected = arg('--expected', null);
  if (!expected && !changedFrom) {
    const distIndex = join(root, 'dist', 'index.html');
    if (!existsSync(distIndex)) {
      console.error('FAIL check:live — dist/index.html missing. Run `npm run build` first, then check:live.');
      process.exit(1);
    }
    expected = entryBundle(readFileSync(distIndex, 'utf8'));
  }
  if (!expected && !changedFrom) {
    console.error('FAIL check:live — no entry bundle (assets/index-*.js) found in dist/index.html.');
    process.exit(1);
  }

  const deadline = Date.now() + (once ? 0 : timeoutMs);
  let lastLive = [];
  let lastError = '';
  for (;;) {
    try {
      const bust = `${url}${url.includes('?') ? '&' : '?'}livecheck=${Date.now()}`;
      const res = await fetch(bust, { headers: { 'cache-control': 'no-cache' }, redirect: 'follow' });
      const html = await res.text();
      lastLive = extractBundles(html);
      if (res.ok && changedFrom && bundleChanged(changedFrom, html)) {
        console.log(`PASS check:live — Cloudflare deployed: live bundle changed ${changedFrom} -> ${entryBundle(html)}`);
        return;
      }
      if (res.ok && !changedFrom && bundlesMatch(expected, html)) {
        console.log(`PASS check:live — live page serves expected bundle ${expected}`);
        return;
      }
      lastError = `HTTP ${res.status}`;
    } catch (e) {
      lastError = String(e?.message || e);
    }
    if (once || Date.now() >= deadline) break;
    console.log(`… live still ${lastLive.join(', ') || '(none)'}; waiting for ${changedFrom ? `a bundle different from ${changedFrom}` : expected}`);
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  console.error(
    `FAIL check:live — Cloudflare bundle mismatch.\n` +
    `  expected (built from pushed head): ${changedFrom ? `any bundle != pre-push baseline ${changedFrom}` : expected}\n` +
    `  live page references:              ${lastLive.join(', ') || '(no bundle found)'} (${lastError})\n` +
    `  The push is NOT live. Do not claim live/device closure and do not\n` +
    `  ask the owner to retest. Check the Cloudflare Pages deployment\n` +
    `  (build log / production branch) and rerun: npm run build && npm run check:live`,
  );
  process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main();
}
