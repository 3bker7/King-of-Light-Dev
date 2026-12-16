// V3.441 AUD-18: embassy agreement reads returned UNKNOWN (null)
// past 100 agreements per side (V3.438 saturation guard). Now both
// sides cursor-page 100/page until a short page proves the end, so
// >100 is read completely — never silently truncated, never
// unknown just for being large. A failed page still throws and the
// caller keeps UNKNOWN (null), so markers are never cleared on a
// partial read.
import { readFileSync } from 'node:fs';
import { collectAllCursorPages } from '../src/net/cursorPages';
import { collectAllCursorPages as marketReExport } from '../src/net/worldMarket';
import { EMBASSY_AGREEMENTS_PAGE_SIZE } from '../src/net/worldEmbassies';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => { c ? pass++ : (fail++, console.log('FAIL', n, d)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), 'version stamp shape', GAME_VERSION);
ok(EMBASSY_AGREEMENTS_PAGE_SIZE === 100, 'embassy page size is 100');
ok(marketReExport === collectAllCursorPages,
  'worldMarket re-exports the shared helper (no forked copy)');

// 250 agreements on one side: 3 pages (100/100/50), all recovered.
const all = Array.from({ length: 250 }, (_, i) => i);
let pages = 0;
const recovered = await collectAllCursorPages(
  EMBASSY_AGREEMENTS_PAGE_SIZE,
  async (cursor: number | null) => {
    pages++;
    const start = cursor === null ? 0 : cursor + 1;
    const items = all.slice(start, start + EMBASSY_AGREEMENTS_PAGE_SIZE);
    return { items, cursor: items.at(-1) ?? null, docCount: items.length };
  }
);
ok(recovered.length === 250 && recovered[249] === 249,
  '250 agreements recovered past the old 100 ceiling');
ok(pages === 3, 'exactly 3 pages for 250 at 100/page', String(pages));

// Exactly 200: third empty page proves the end, nothing duplicated.
let pages200 = 0;
const exact = await collectAllCursorPages(100, async (cursor: number | null) => {
  pages200++;
  const start = cursor === null ? 0 : cursor + 1;
  const items = all.slice(0, 200).slice(start, start + 100);
  return { items, cursor: items.at(-1) ?? null, docCount: items.length };
});
ok(exact.length === 200 && new Set(exact).size === 200 && pages200 === 3,
  'exact multiple pages to empty proof page, no duplicates');

// Empty side: one page, proven [] (not unknown).
const empty = await collectAllCursorPages(100, async () => ({
  items: [] as number[], cursor: null, docCount: 0,
}));
ok(empty.length === 0, 'empty side is proven empty');

// Stuck cursor throws instead of looping or truncating silently.
let threw = false;
try {
  await collectAllCursorPages(1, async () => ({ items: [1], cursor: 1, docCount: 1 }));
} catch { threw = true; }
ok(threw, 'non-advancing cursor throws (caller keeps UNKNOWN)');

// Source wiring: both sides paged, old saturation guard gone.
const emb = readFileSync('src/net/worldEmbassies.ts', 'utf8');
ok(emb.includes("fetchSide('hostUid')") && emb.includes("fetchSide('guestUid')"),
  'both host and guest sides cursor-page');
ok(emb.includes('startAfter(cursor)') &&
   emb.includes('limit(EMBASSY_AGREEMENTS_PAGE_SIZE)'),
  'pages use startAfter cursor + page-size limit');
ok(!emb.includes('limit(101)') && !emb.includes('.size > 100'),
  'old 101-probe saturation guard removed');
ok(emb.includes('collectAllCursorPages('),
  'embassy read uses shared pagination helper');

const T = Date.UTC(2026, 11, 17, 0);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok(Number.isFinite(sim.gold) && sim.citizens.length > 0, 'one-minute simulation clean');

console.log(`v3441 embassy pagination: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
