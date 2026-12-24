// V3.2616 — diagnostic DOM guard for build-card overlap.
// Root cause of the reported card overlap was never
// proven, so CSS stays on HOLD: this slice only marks
// every build card (data-build-card) and its primary
// touch targets (data-build-card-touch), and ships a
// measurement the live page can run
// (window.__noorBuildCardOverlap) reporting, per card,
// getBoundingClientRect, pairwise intersection area,
// elementsFromPoint at each fully-visible card centre,
// and touch size. Acceptance: intersection 0, touch
// >= 44x44, centre hit = own card, in 390x844 and
// 844x390, on open and after scrolling the sheet.
// The fake-DOM scenes below model the real sheet
// geometry (wrapper px-2, scroll p-2.5, space-y-1.5
// gap 6px, card border 1px); negative controls prove
// the guard actually fails on overlap / cover / small
// touch instead of always passing.
import { readFileSync } from 'node:fs';
import {
  measureBuildCardOverlap,
  rectIntersectionArea,
} from '../src/components/buildCardOverlap';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2616', num(GAME_VERSION) >= 2616,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32616-build-card-overlap-dom-test.ts'"));

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('theme cards marked data-build-card',
  dock.includes('data-build-card={id}'));
ok('bridge cards marked data-build-card',
  dock.includes('data-build-card={`bridge:${def.kind}`}'));
ok('select and info marked as touch targets',
  dock.includes('data-build-card-touch="select"') &&
  dock.includes('data-build-card-touch="info"'));
ok('diagnostic installed for live measurement',
  dock.includes('installBuildCardOverlapDiagnostic'));
ok('cards stay in normal flow with 6px gap (no CSS fix)',
  dock.includes('const renderThemeCards = () => (\n    <div className="space-y-1.5">') &&
  !/data-build-card=\{id\}[\s\S]{0,200}absolute/.test(dock));
ok('sheet scroll container unchanged',
  dock.includes('flex-1 overflow-y-auto parchment-scroll p-2.5'));

// --- fake DOM -------------------------------------------------
type Rect = { x: number; y: number; width: number; height: number };
class FakeEl {
  dataset: Record<string, string> = {};
  children: FakeEl[] = [];
  parent: FakeEl | null = null;
  parentElement: FakeEl | null = null;
  style = { overflowX: 'visible', overflowY: 'visible' };
  clientLeft = 0; clientTop = 0;
  clientWidth = 0; clientHeight = 0;
  offsetWidth = 0; offsetHeight = 0;
  constructor(public rect: Rect, attrs: Record<string, string> = {}) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'data-build-card') this.dataset.buildCard = v;
      if (k === 'data-build-card-touch') this.dataset.buildCardTouch = v;
    }
    this.attrs = attrs;
    this.clientWidth = rect.width;
    this.clientHeight = rect.height;
    this.offsetWidth = rect.width;
    this.offsetHeight = rect.height;
  }
  attrs: Record<string, string>;
  tagName = 'DIV';
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  add(c: FakeEl) { c.parent = this; c.parentElement = this;
    this.children.push(c); return c; }
  contains(o: FakeEl): boolean {
    let el: FakeEl | null = o;
    while (el) { if (el === this) return true; el = el.parent; }
    return false;
  }
  getBoundingClientRect() {
    const r = this.rect;
    return { ...r, left: r.x, top: r.y,
      right: r.x + r.width, bottom: r.y + r.height };
  }
  matches(sel: string) {
    return sel === '[data-build-card]'
      ? 'data-build-card' in this.attrs
      : sel === '[data-build-card-touch]'
        ? 'data-build-card-touch' in this.attrs : false;
  }
  closest(sel: string): FakeEl | null {
    let el: FakeEl | null = this;
    while (el) { if (el.matches(sel)) return el; el = el.parent; }
    return null;
  }
  querySelectorAll(sel: string): FakeEl[] {
    const out: FakeEl[] = [];
    const walk = (el: FakeEl) => {
      for (const c of el.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
}
class FakeDoc extends FakeEl {
  cover: FakeEl | null = null;
  defaultView = {
    innerWidth: 390, innerHeight: 844,
    getComputedStyle: (el: FakeEl) => el.style,
  };
  constructor() { super({ x: 0, y: 0, width: 0, height: 0 }); }
  elementsFromPoint(x: number, y: number): FakeEl[] {
    const hits: FakeEl[] = [];
    const walk = (el: FakeEl) => {
      for (const c of el.children) {
        const r = c.rect;
        if (x >= r.x && x < r.x + r.width &&
            y >= r.y && y < r.y + r.height) hits.push(c);
        walk(c);
      }
    };
    walk(this);
    // Deepest last-painted first, like the real API.
    hits.reverse();
    if (this.cover) {
      const r = this.cover.rect;
      if (x >= r.x && x < r.x + r.width &&
          y >= r.y && y < r.y + r.height) hits.unshift(this.cover);
    }
    return hits;
  }
}

// Sheet geometry from BuildDock classes: wrapper px-2
// (8px each side), panel border 2px, scroll p-2.5
// (10px), cards space-y-1.5 (6px gap). Card row: select
// flex-1 min-h-11 + info w-11 min-h-11 with my-1.5 ml-1.5.
function scene(vw: number, vh: number, scrollTop: number,
               count = 8, cardH = 92) {
  const doc = new FakeDoc();
  const sheetW = vw - 16;
  const cardW = sheetW - 4 - 20;
  const cardX = 8 + 2 + 10;
  const sheetH = Math.min(Math.floor(vh * 0.45), 380);
  const sheetY = vh - 64 - 6 - sheetH;
  const listY = sheetY + 60 + 10; // header ~60 + p-2.5
  for (let i = 0; i < count; i++) {
    const y = listY + i * (cardH + 6) - scrollTop;
    const card = doc.add(new FakeEl(
      { x: cardX, y, width: cardW, height: cardH },
      { 'data-build-card': `theme${i}` }));
    const row = card.add(new FakeEl(
      { x: cardX, y, width: cardW, height: 56 }));
    row.add(new FakeEl(
      { x: cardX + 50, y, width: cardW - 50, height: 56 },
      { 'data-build-card-touch': 'select' }));
    row.add(new FakeEl(
      { x: cardX + 6, y: y + 6, width: 44, height: 44 },
      { 'data-build-card-touch': 'info' }));
  }
  return doc;
}

for (const [vw, vh] of [[390, 844], [844, 390]] as const) {
  for (const [label, scroll] of
       [['open', 0], ['after scroll', 196]] as const) {
    const report = measureBuildCardOverlap(
      scene(vw, vh, scroll) as any, { width: vw, height: vh });
    ok(`${vw}x${vh} ${label}: cards measured`,
      report.cards.length === 8, JSON.stringify(report.cards.length));
    ok(`${vw}x${vh} ${label}: intersection 0`,
      report.intersections.length === 0 &&
      report.maxIntersectionArea === 0,
      JSON.stringify(report.intersections));
    ok(`${vw}x${vh} ${label}: touch >= 44x44`,
      report.smallTouchTargets.length === 0 &&
      report.cards.every((c) => c.touchTargets.length === 2 &&
        c.touchTargets.every((t) => t.width >= 44 && t.height >= 44)),
      JSON.stringify(report.smallTouchTargets));
    ok(`${vw}x${vh} ${label}: centre hit is own card`,
      report.coveredCentres.length === 0 &&
      report.cards.some((c) => c.centreHit === 'own'),
      JSON.stringify(report.coveredCentres));
    ok(`${vw}x${vh} ${label}: report ok`, report.ok);
  }
}

// Negative controls: the guard must catch real defects.
{
  const doc = scene(390, 844, 0);
  doc.children[1].rect.y -= 20; // overlap card0 by 14px
  const r = measureBuildCardOverlap(doc as any,
    { width: 390, height: 844 });
  ok('control: overlap detected',
    !r.ok && r.intersections.length >= 1 &&
    r.maxIntersectionArea > 0, JSON.stringify(r.intersections));
}
{
  const doc = scene(390, 844, 0);
  doc.cover = new FakeEl(
    { x: 0, y: 400, width: 390, height: 200 });
  const r = measureBuildCardOverlap(doc as any,
    { width: 390, height: 844 });
  ok('control: covered centre detected',
    !r.ok && r.coveredCentres.length >= 1,
    JSON.stringify(r.coveredCentres));
}
{
  const doc = scene(390, 844, 0);
  const info = doc.children[0].children[0].children[1];
  info.rect.width = 32; info.rect.height = 32;
  const r = measureBuildCardOverlap(doc as any,
    { width: 390, height: 844 });
  ok('control: small touch detected',
    !r.ok && r.smallTouchTargets.length === 1,
    JSON.stringify(r.smallTouchTargets));
}
ok('intersection area exact',
  rectIntersectionArea(
    { x: 0, y: 0, width: 100, height: 50 },
    { x: 60, y: 30, width: 100, height: 50 }) === 40 * 20 &&
  rectIntersectionArea(
    { x: 0, y: 0, width: 100, height: 50 },
    { x: 100, y: 0, width: 100, height: 50 }) === 0);

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
