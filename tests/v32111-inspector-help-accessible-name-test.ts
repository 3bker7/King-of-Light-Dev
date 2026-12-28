// V3.2111 — owner tutorial defect follow-up (team
// research): the Inspector land-requests help «؟»
// button carried title «ما هذه الطلبات؟» only, so
// its accessible name was just «؟» — a screen reader
// announces a bare question mark, touch never shows
// the title, and the tutorial glow scans [aria-label]
// only. Its 16 sibling «؟» buttons already carry
// aria-label (BuildDock/CitizenCard/BoursePanel/
// SharesPanel/Inspector itself). Now it carries
// aria-label with the same words, title kept.
import { readFileSync, readdirSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32111-inspector-help-accessible-name-test.ts'"));
const label = 'ما هذه الطلبات؟';
ok('label under 12 words',
  label.split(/\s+/).filter(Boolean).length < 12);
const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
const at = insp.indexOf(`title="${label}"`);
const chunk = at >= 0
  ? insp.slice(Math.max(0, at - 400), at + 200) : '';
ok('inspector help keeps title', at >= 0);
ok('inspector help has aria-label same words',
  chunk.includes(`aria-label="${label}"`), chunk);
ok('inspector help stays 44px touch target',
  /w-11 h-11/.test(chunk));
ok('inspector help only toggles local help',
  chunk.includes('setBusinessReqHelpOpen') &&
  !/dispatch|practice|onSet|onOpen/.test(chunk));
// No tutorial ring stolen: the glow matches
// label.includes(beatTargetAr); no step target may
// be a substring of the new label.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('no tutorial target inside new label',
  targets.every((t) => !label.includes(t)),
  targets.filter((t) => label.includes(t)).join(' '));
// Invariant, no repeat: every button in src whose
// visible text is only «؟» carries an aria-label,
// so its accessible name is never a bare mark.
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`)
      : e.name.endsWith('.tsx') ? [`${dir}/${e.name}`] : []);
const offenders: string[] = [];
let markButtons = 0;
// Opening-tag scan honouring {…} nesting, so the
// `>` of an onClick arrow never ends the tag early.
const buttonTags = (src: string) => {
  const tags: Array<{ tag: string; index: number }> = [];
  for (const m of src.matchAll(/<button\b/g)) {
    let i = m.index + m[0].length, depth = 0, quote = '';
    for (; i < src.length; i++) {
      const ch = src[i];
      if (quote) { if (ch === quote) quote = ''; continue; }
      if (ch === '"' || ch === "'" || ch === '`') quote = ch;
      else if (ch === '{') depth++;
      else if (ch === '}') depth--;
      else if (ch === '>' && depth === 0) break;
    }
    tags.push({ tag: src.slice(m.index, i + 1), index: m.index });
  }
  return tags;
};
for (const file of walk('src')) {
  const src = readFileSync(file, 'utf8');
  for (const m of buttonTags(src)) {
    const rest = src.slice(m.index + m.tag.length);
    const end = rest.indexOf('</button>');
    const body = end >= 0 ? rest.slice(0, end) : '';
    const visible = body
      .replace(/<[^>]*>/gs, ' ')
      .replace(/\{[^}]*\}/gs, ' ')
      .trim();
    if (visible !== '؟') continue;
    markButtons++;
    if (!m.tag.includes('aria-label')) {
      const line = src.slice(0, m.index).split('\n').length;
      offenders.push(`${file}:${line}`);
    }
  }
}
ok('mark-only buttons counted', markButtons >= 17,
  String(markButtons));
ok('no mark-only button without aria-label',
  offenders.length === 0, offenders.join(' '));
// Card placement 390x844: zero overlap with the
// Inspector panel header help ring (44px button in
// the land-requests section header), inside screen.
// Geometric measure; no live DOM in this guard.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 120, w: 56, h: 56 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 112, w: 374, h: 72 }], target });
ok('390x844 zero overlap card help ring',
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
