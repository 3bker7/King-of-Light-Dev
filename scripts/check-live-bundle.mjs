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
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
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

// V3.2741 Release Assurance gate C: the public domain is refused
// as a check target (it was the old default — a safety hole: a dev
// push could be "verified" against the untouched public site).
// Default target is the development domain.
export function assertDevTarget(url) {
  try {
    const host = new URL(url).hostname;
    return host !== 'nourelsh3b.pages.dev';
  } catch { return false; }
}

// Classify one fetched resource. SPA fallback (HTML served for a
// JS/CSS/public asset, even with HTTP 200) is a FAIL.
export function classifyResource(status, contentType, bodyStart, kind) {
  if (status < 200 || status >= 300) return 'FAIL';
  const type = String(contentType || '').toLowerCase();
  const body = String(bodyStart || '').trimStart().toLowerCase();
  const html = type.includes('text/html') ||
    body.startsWith('<!doctype') || body.startsWith('<html');
  if (kind !== 'html' && html) return 'FAIL';
  if (kind === 'js' && !/javascript|ecmascript/.test(type)) return 'FAIL';
  if (kind === 'css' && !type.includes('text/css')) return 'FAIL';
  return 'PASS';
}

function kindOf(path) {
  if (path.endsWith('.js')) return 'js';
  if (path.endsWith('.css')) return 'css';
  if (path.endsWith('.html')) return 'html';
  return 'public';
}

// --full: fetch every dist resource (entry, chunks, .css and
// public copies) with bounded concurrency; each must return a
// compatible content-type and, for public copies, byte-identical
// content to dist (hash match). _headers is config, never served.
async function verifyFullInventory(baseUrl) {
  const distDir = join(root, 'dist');
  if (!existsSync(distDir)) {
    console.error('FAIL check:live --full — dist/ missing. Run `npm run build` first.');
    process.exit(1);
  }
  const walk = (d) => readdirSync(join(distDir, d), { withFileTypes: true })
    .flatMap((e) => {
      const r = d ? `${d}/${e.name}` : e.name;
      return e.isDirectory() ? walk(r) : [r];
    });
  const inventory = walk('').filter((p) => p !== '_headers').sort();
  const publicSet = new Set(
    walk('').filter((p) => existsSync(join(root, 'public', p))));
  let failures = 0;
  const queue = [...inventory];
  async function worker() {
    while (queue.length) {
      const path = queue.shift();
      const url = new URL(path, baseUrl).href;
      try {
        const res = await fetch(url, { headers: { 'cache-control': 'no-cache' } });
        const buf = Buffer.from(await res.arrayBuffer());
        const verdict = classifyResource(res.status,
          res.headers.get('content-type'),
          buf.subarray(0, 64).toString('utf8'), kindOf(path));
        let hashOk = true;
        if (publicSet.has(path) && verdict === 'PASS') {
          const local = readFileSync(join(distDir, path));
          hashOk = createHash('sha256').update(buf).digest('hex') ===
            createHash('sha256').update(local).digest('hex');
        }
        if (verdict !== 'PASS' || !hashOk) {
          failures++;
          console.error(`FAIL resource ${path} HTTP ${res.status} ` +
            `${res.headers.get('content-type')}${hashOk ? '' : ' hash-mismatch'}`);
        }
      } catch (e) {
        failures++;
        console.error(`FAIL resource ${path} ${e?.message || e}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  if (failures) {
    console.error(`FAIL check:live --full — ${failures}/${inventory.length} resources bad`);
    process.exit(1);
  }
  console.log(`PASS check:live --full — ${inventory.length} resources ` +
    `(js/css/public) verified on ${baseUrl}`);
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function main() {
  const url = arg('--url', process.env.LIVE_URL || 'https://dev-elsh3b.pages.dev/');
  if (!assertDevTarget(url)) {
    console.error(`FAIL check:live — refusing public domain target ${url}; ` +
      'this checker verifies the development deployment only.');
    process.exit(1);
  }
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
        if (process.argv.includes('--full')) await verifyFullInventory(url);
        return;
      }
      if (res.ok && !changedFrom && bundlesMatch(expected, html)) {
        console.log(`PASS check:live — live page serves expected bundle ${expected}`);
        if (process.argv.includes('--full')) await verifyFullInventory(url);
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
