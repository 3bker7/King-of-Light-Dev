// V3.2619 — build-card diagnostic scroll clipping.
//
// V3.2616 measured a card centre only when the whole
// card fitted the viewport. That misses both directions
// of the real BuildDock sheet: a partly clipped card
// whose centre is visible was never hit-tested, and a
// card whose centre is clipped by the overflow-y-auto
// sheet but still inside the viewport could be called
// "covered" by whatever paints at that point. The
// visible region is the card rect intersected with the
// viewport and every clipping ancestor (overflow
// hidden/clip/auto/scroll), axis by axis. Centre
// outside that region is "clipped" and must not call
// elementsFromPoint; centre inside is own/covered by
// the topmost hit. Diagnostic only: no CSS change.
import { readFileSync } from 'node:fs';
import { measureBuildCardOverlap }
  from '../src/components/buildCardOverlap';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2619', num(GAME_VERSION) >= 2619,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32619-build-card-scroll-clip-test.ts'"));
const src = readFileSync(
  'src/components/buildCardOverlap.ts', 'utf8');
ok('clipping ancestors are walked',
  /overflowX/.test(src) && /overflowY/.test(src) &&
  /parentElement/.test(src));
ok('no CSS fix smuggled into the diagnostic',
  readFileSync('src/components/BuildDock.tsx', 'utf8')
    .includes('flex-1 overflow-y-auto parchment-scroll p-2.5'));

// --- fake DOM with real ancestor chains -----------------
type Rect = { x: number; y: number; width: number; height: number };
class FakeEl {
  children: FakeEl[] = [];
  parent: FakeEl | null = null;
  parentElement: FakeEl | null = null;
  style: Record<string, string> = {};
  tagName = 'DIV';
  clientLeft = 0; clientTop = 0;
  clientWidth = 0; clientHeight = 0;
  offsetWidth = 0; offsetHeight = 0;
  constructor(public rect: Rect,
              public attrs: Record<string, string> = {},
              overflow: [string, string] = ['visible', 'visible']) {
    this.style.overflowX = overflow[0];
    this.style.overflowY = overflow[1];
    this.clientWidth = rect.width;
    this.clientHeight = rect.height;
    this.offsetWidth = rect.width;
    this.offsetHeight = rect.height;
  }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  add(c: FakeEl) {
    c.parent = this; c.parentElement = this;
    this.children.push(c); return c;
  }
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
  hitCalls = 0;
  defaultView = {
    innerWidth: 390, innerHeight: 844,
    getComputedStyle: (el: FakeEl) => el.style,
  };
  constructor() { super({ x: 0, y: 0, width: 390, height: 844 }); }
  elementsFromPoint(x: number, y: number): FakeEl[] {
    this.hitCalls++;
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
    hits.reverse();
    if (this.cover) {
      const r = this.cover.rect;
      if (x >= r.x && x < r.x + r.width &&
          y >= r.y && y < r.y + r.height) hits.unshift(this.cover);
    }
    return hits;
  }
}

// One card inside a chain of ancestors (outermost first).
// Card is 300x92 at (20, cardY); centre (170, cardY+46).
function scene(cardY: number,
               ancestors: Array<[Rect, [string, string],
                 Partial<FakeEl>?]> = [],
               cover = false,
               cardOverflow: [string, string] =
                 ['visible', 'visible']) {
  const doc = new FakeDoc();
  let parent: FakeEl = doc;
  for (const [rect, overflow, extra] of ancestors) {
    const el = parent.add(new FakeEl(rect, {}, overflow));
    if (extra) Object.assign(el, extra);
    parent = el;
  }
  const card = parent.add(new FakeEl(
    { x: 20, y: cardY, width: 300, height: 92 },
    { 'data-build-card': 'theme0' }, cardOverflow));
  card.add(new FakeEl(
    { x: 70, y: cardY, width: 250, height: 56 },
    { 'data-build-card-touch': 'select' }));
  card.add(new FakeEl(
    { x: 26, y: cardY + 6, width: 44, height: 44 },
    { 'data-build-card-touch': 'info' }));
  if (cover) doc.cover = new FakeEl(
    { x: 0, y: cardY, width: 390, height: 92 },
    { 'data-ui': 'overlay' });
  return doc;
}
const measure = (doc: FakeDoc) =>
  measureBuildCardOverlap(doc as any, { width: 390, height: 844 });

// 1. Fully visible card, no clipping ancestor: own.
{
  const r = measure(scene(300));
  ok('1 full card centre own',
    r.cards[0].centreHit === 'own' && r.ok,
    JSON.stringify(r.cards[0]));
}
// 2. Partly clipped by the scroll sheet (top 40px cut),
// centre visible: must be hit-tested, own.
{
  const doc = scene(780,
    [[{ x: 8, y: 700, width: 374, height: 300 },
      ['visible', 'auto']]]);
  const r = measure(doc);
  ok('2 clipped card, visible centre own',
    r.cards[0].centreHit === 'own' && doc.hitCalls === 1,
    JSON.stringify(r.cards[0]) + ` hits=${doc.hitCalls}`);
}
// 3. Centre clipped by the sheet but inside the
// viewport, overlay painting there: clipped, never
// covered, and elementsFromPoint is not called.
{
  const doc = scene(300,
    [[{ x: 8, y: 400, width: 374, height: 300 },
      ['visible', 'auto']]], true);
  const r = measure(doc);
  ok('3 centre clipped by sheet is clipped not covered',
    r.cards[0].centreHit === 'clipped' &&
    r.coveredCentres.length === 0 && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]) + ` hits=${doc.hitCalls}`);
}
// 4. Two nested clipping containers: the inner one
// decides; centre outside it is clipped.
{
  const doc = scene(300, [
    [{ x: 0, y: 200, width: 390, height: 500 },
      ['hidden', 'hidden']],
    [{ x: 8, y: 400, width: 374, height: 300 },
      ['visible', 'scroll']],
  ]);
  const r = measure(doc);
  ok('4 nested containers intersect',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}
// 5. One-axis clipping: overflow-x hidden cuts the
// centre horizontally even though y is visible...
{
  const doc = scene(300,
    [[{ x: 200, y: 0, width: 190, height: 844 },
      ['clip', 'visible']]]);
  const r = measure(doc);
  ok('5a x-only clip cuts centre',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}
// ...and overflow-y visible does not clip vertically
// even when the ancestor box ends above the centre.
{
  const doc = scene(300,
    [[{ x: 0, y: 0, width: 390, height: 320 },
      ['clip', 'visible']]]);
  const r = measure(doc);
  ok('5b y visible does not clip',
    r.cards[0].centreHit === 'own',
    JSON.stringify(r.cards[0]));
}
// 6. Visible ancestor smaller than the card: no clip.
{
  const r = measure(scene(300,
    [[{ x: 0, y: 0, width: 100, height: 100 },
      ['visible', 'visible']]]));
  ok('6 visible ancestor does not clip',
    r.cards[0].centreHit === 'own', JSON.stringify(r.cards[0]));
}
// 7. Overlay over a visible centre: covered, named.
{
  const r = measure(scene(300, [], true));
  ok('7 overlay centre covered',
    r.cards[0].centreHit === 'covered' && !r.ok &&
    r.coveredCentres.length === 1,
    JSON.stringify(r.coveredCentres));
}
// 8. Partly clipped, centre visible, overlay there:
// covered (clipping must not hide a real cover).
{
  const r = measure(scene(780,
    [[{ x: 8, y: 700, width: 374, height: 300 },
      ['visible', 'auto']]], true));
  ok('8 clipped card visible centre covered',
    r.cards[0].centreHit === 'covered' && !r.ok,
    JSON.stringify(r.cards[0]));
}
// 9. Centre outside the viewport: clipped, no hit test.
{
  const doc = scene(820);
  const r = measure(doc);
  ok('9 centre outside viewport clipped',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]) + ` hits=${doc.hitCalls}`);
}
// Landscape sheet: same law at 844x390.
{
  const doc = scene(120,
    [[{ x: 8, y: 200, width: 828, height: 176 },
      ['visible', 'auto']]], true);
  const r = measureBuildCardOverlap(doc as any,
    { width: 844, height: 390 });
  ok('landscape centre clipped by sheet not covered',
    r.cards[0].centreHit === 'clipped' &&
    r.coveredCentres.length === 0 && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}

// Audit-hardened edges (independent audit GO conditions).
{
  // Centre in the ancestor border strip: padding box
  // starts at y=302, centre y=301 paints nowhere.
  const doc = scene(255,
    [[{ x: 8, y: 300, width: 374, height: 300 },
      ['visible', 'auto'],
      { clientTop: 2, clientHeight: 296 }]]);
  const r = measure(doc);
  ok('border strip centre clipped',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}
{
  // Scaled ancestor (panel-rise): rect is half layout
  // size; clip must scale client units with it.
  const doc = scene(300,
    [[{ x: 0, y: 250, width: 195, height: 200 },
      ['auto', 'auto'],
      { clientLeft: 2, clientTop: 2, clientWidth: 386,
        clientHeight: 396, offsetWidth: 390,
        offsetHeight: 400 }]]);
  const r = measure(doc);
  ok('scaled ancestor clip rect scaled',
    r.cards[0].visibleRect !== null &&
    Math.abs(r.cards[0].visibleRect!.x - 20) < 0.01 &&
    Math.abs(r.cards[0].visibleRect!.width - 174) < 0.01,
    JSON.stringify(r.cards[0].visibleRect));
}
{
  // Half-open boundary: centre exactly on clip bottom.
  const doc = scene(300,
    [[{ x: 8, y: 100, width: 374, height: 246 },
      ['visible', 'auto']]]);
  const r = measure(doc);
  ok('centre on clip edge clipped',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}
{
  // Card's own overflow never clips its own centre.
  const r = measure(scene(300, [], false, ['hidden', 'hidden']));
  ok('card own overflow still own',
    r.cards[0].centreHit === 'own', JSON.stringify(r.cards[0]));
}
{
  // All clipped verifies nothing: ok must be false.
  const r = measure(scene(300,
    [[{ x: 8, y: 400, width: 374, height: 300 },
      ['visible', 'auto']]]));
  ok('all clipped report not ok',
    r.cards[0].centreHit === 'clipped' && !r.ok,
    JSON.stringify(r.cards[0]));
}
{
  // Zero-size card: clipped, no hit test.
  const doc = scene(300);
  const card = doc.children[0];
  card.rect.height = 0;
  const r = measure(doc);
  ok('zero-size card clipped',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}
{
  // Reverse nesting: outer clips, inner allows.
  const doc = scene(300, [
    [{ x: 0, y: 400, width: 390, height: 400 },
      ['hidden', 'hidden']],
    [{ x: 8, y: 200, width: 374, height: 500 },
      ['visible', 'auto']],
  ]);
  const r = measure(doc);
  ok('outer container clips past inner',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0,
    JSON.stringify(r.cards[0]));
}

{
  // getComputedStyle throwing is unmeasured, never
  // visible: clipped with zero hit calls (ChatGPT audit).
  const doc = scene(300);
  (doc.defaultView as any).getComputedStyle = () => {
    throw new Error('no style');
  };
  const r = measure(doc);
  ok('computed-style failure fails closed',
    r.cards[0].centreHit === 'clipped' && doc.hitCalls === 0 &&
    r.cards[0].visibleRect === null,
    JSON.stringify(r.cards[0]));
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
