// V3.2687 — entry modulepreload closure.
//
// main.tsx dynamic-imports App + initializeGame only
// after the boot chunk downloads, parses, executes,
// paints the welcome screen and yields. Their static
// closure (App + initializeGame + citizens +
// three.core + goldLedger + openWorld, 2,722,211 B
// V3.2691: three.core decoupled from that closure
// (worldMath local clamp/smoothstep, Shape builders
// in lazy worldShape) — five chunks preload now,
// three.core stays lazy with WorldCanvas.
// raw in the V3.2686 build) was invisible to the
// browser preload scanner until that moment, so cold
// entry paid a dead discovery sequence while the
// network sat partly idle (Instinct baseline: cold
// app-import up to 8080.4ms, long tasks 75-78% of
// cold entry). Injecting modulepreload links for
// exactly that closure into generated index.html
// changes fetch timing only: same files, no extra
// bytes, no order/cap/identity/save change. Truly
// optional lazy chunks (Firestore, Admin, WorldMap,
// GLTFLoader) are never preloaded here.
// V3.2701: App no longer statically imports
// initializeGame, so the bundler split the shared
// gameState chunk (978,223 B) out of the old
// initializeGame chunk (978,899 B -> 710 B wrapper).
// gameState is now its own entry-closure chunk and
// must preload high too, or cold entry rediscovers
// the biggest chunk late.
// V3.2703: WorldCanvas is lazy-imported in App but
// it is NOT optional — the entry button gate is
// save+world only (ESSENTIAL_BOOT_STEPS) and world
// is its first frame, so every entry waits for its
// chunk (1,029,050 B, includes three). Without a
// preload its download only started after App
// mounted (after await bootInit), serialising ~1 MB
// behind the entry closure. It now preloads last
// with fetchpriority="low": the download overlaps
// the high-priority closure without competing with
// it and usually finishes before App mounts. Same
// bytes, fetch timing only; App keeps the lazy
// import, so parse/execute is not pulled earlier.
const ENTRY_CLOSURE = [
  { pattern: /^assets\/App-[^/]+\.js$/, priority: 'high' },
  { pattern: /^assets\/initializeGame-[^/]+\.js$/, priority: 'high' },
  { pattern: /^assets\/gameState-[^/]+\.js$/, priority: 'high' },
  { pattern: /^assets\/citizens-[^/]+\.js$/, priority: null },
  { pattern: /^assets\/goldLedger-[^/]+\.js$/, priority: null },
  { pattern: /^assets\/openWorld-[^/]+\.js$/, priority: null },
  { pattern: /^assets\/WorldCanvas-[^/]+\.js$/, priority: 'low' },
];

export function entryModulePreloadLinks(fileNames) {
  const links = [];
  for (const { pattern, priority } of ENTRY_CLOSURE) {
    const file = fileNames.find((f) => pattern.test(f));
    if (!file) continue;
    const fp = priority ? ` fetchpriority="${priority}"` : '';
    links.push(
      `<link rel="modulepreload" crossorigin${fp} href="/${file}">`);
  }
  return links;
}

export function injectEntryModulePreloads(html, fileNames) {
  if (html.includes('data-entry-preload')) return html;
  const links = entryModulePreloadLinks(fileNames);
  if (!links.length || !html.includes('</head>')) return html;
  const block =
    `<!-- data-entry-preload V3.2687 -->\n    ` +
    links.join('\n    ') + '\n  ';
  return html.replace('</head>', `${block}</head>`);
}
