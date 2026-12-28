// V3.2111 — owner tutorial defect follow-up (team
// research): four icon-only buttons carried title
// only, no aria-label — embassy refresh, market
// refresh, world-map refresh, shared-world save-now.
// Title alone is no accessible name: a screen reader
// announces an unnamed button, and the tutorial glow
// scans [aria-label] only, so these controls were
// invisible to it too. Neighbouring close buttons
// already carry aria-label. Now each carries the
// same words as aria-label, title kept for hover.
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32110-icon-button-accessible-name-test.ts'"));
const words = (s: string) =>
  s.split(/\s+/).filter(Boolean).length;
// The four buttons: title kept, aria-label same words.
const four: Array<[string, string, string]> = [
  ['embassy refresh', 'src/components/EmbassyOverlay.tsx',
    'تحديث السفارات'],
  ['market refresh', 'src/components/MarketOverlay.tsx',
    'تحديث العروض'],
  ['worldmap refresh', 'src/components/WorldMapOverlay.tsx',
    'تحديث الخريطة'],
  ['shared save-now', 'src/components/SharedWorldOverlay.tsx',
    'احفظ مملكتك الآن'],
];
for (const [name, file, label] of four) {
  const src = readFileSync(file, 'utf8');
  const at = src.indexOf(`title="${label}"`);
  const chunk = at >= 0
    ? src.slice(Math.max(0, at - 300), at + 300) : '';
  ok(`${name} keeps title`, at >= 0);
  ok(`${name} has aria-label same words`,
    chunk.includes(`aria-label="${label}"`), chunk);
  ok(`${name} label under 12 words`, words(label) < 12);
  ok(`${name} stays 44px touch target`,
    /w-11 h-11|h-11 w-11/.test(chunk));
}
// Invariant, no repeat: no button in src carries a
// title without aria-label unless it also shows
// visible text (its accessible name). Icon-only
// title-only buttons must be zero.
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`)
      : e.name.endsWith('.tsx') ? [`${dir}/${e.name}`] : []);
const offenders: string[] = [];
for (const file of walk('src')) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/<button\b[^>]*>/gs)) {
    const tag = m[0];
    if (!tag.includes('title=') ||
        tag.includes('aria-label')) continue;
    const rest = src.slice(m.index + tag.length);
    const end = rest.indexOf('</button>');
    const body = end >= 0 ? rest.slice(0, end) : '';
    const visible = body
      .replace(/<[^>]*>/gs, ' ')
      .replace(/\{[^}]*\}/gs, ' ')
      .trim();
    if (!visible) {
      const line = src.slice(0, m.index).split('\n').length;
      offenders.push(`${file}:${line}`);
    }
  }
}
ok('no icon-only title-only button in src',
  offenders.length === 0, offenders.join(' '));
// Card placement 390x844: zero overlap with a panel
// header refresh ring (44px, top corner), inside.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 52, y: 68, w: 56, h: 56 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 60, w: 374, h: 72 }], target });
ok('390x844 zero overlap card refresh ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
