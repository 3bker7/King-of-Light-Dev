// V3.859 — world newsletter top-movers line joined three movers
// (two-word resource names) into one visual line reaching 13
// words, and the bourse panel swallowed embedded line breaks in
// stored newsletter lines (احمد law 2026-12-17: full details
// under 12 words). Each mover now its own short line; panel
// preserves breaks.
import { readFileSync } from 'node:fs';
import {
  buildLocalFromWorldLines,
  buildNewsletterLines,
} from '../src/net/worldNewsletter';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Three two-word resources move most: lamb/beef/goldOre.
const prices: Record<string, number> = { lamb: 200, beef: 190, goldOre: 180 };
const previousPrices: Record<string, number> = { lamb: 100, beef: 100, goldOre: 100 };
const worldBourse = { prices, previousPrices, inflationIndex: 102 } as never;

const oldJoined = 'أبرز تحركات آخر سعر عالم محفوظ: لحم الغنم (+100%)، لحم البقر (+90%)، خام الذهب (+80%).';
check('old joined movers line reached 13 words', words(oldJoined) >= 12,
  `${words(oldJoined)} words`);

const lines = buildNewsletterLines({
  worldBourse,
  yesterdayMarketStats: null,
  kingdoms: [],
  activeEmbassiesCount: null,
  worldPalaceGold: null,
  peoplesBankNetWorth: null,
} as never);
check('newsletter movers title own line',
  lines[0] === 'أبرز تحركات آخر سعر عالم محفوظ:', lines.join(' | '));
check('each newsletter mover own short line',
  lines.slice(1, 4).length === 3 &&
  lines.slice(1, 4).every((l) => words(l) < 12 && !l.includes('،')),
  lines.join(' | '));
check('newsletter lines all under 12 words per visual line',
  lines.every((l) => l.split('\n').every((p) => words(p) < 12)),
  lines.join(' | '));

const local = buildLocalFromWorldLines(worldBourse, 100);
check('local movers title own line',
  local.includes('أكبر التغيّرات العالمية:'), local.join(' | '));
check('each local mover own short line',
  local.filter((l) => l.includes('%')).length === 3 &&
  local.filter((l) => l.includes('%')).every((l) => words(l) < 12 && !l.includes('·')),
  local.join(' | '));

const panel = readFileSync(
  new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
check('panel preserves newsletter line breaks',
  panel.includes('<li key={`wn-${idx}`} className="whitespace-pre-line">') &&
  panel.includes('<li key={`fw-${idx}`} className="whitespace-pre-line">'));
check('version at least V3.859', /^V3\.(\d+)$/.test(GAME_VERSION) && Number(GAME_VERSION.slice(3)) >= 859, GAME_VERSION);

console.log(`\n==== V3.859 NEWSLETTER MOVERS SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
