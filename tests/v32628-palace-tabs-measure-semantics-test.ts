// V3.2628 — palace-tabs measurement semantics.
//
// ChatGPT audit of V3.2627 (pulse 2026-12-24): the
// palace offices overlay is an intended fixed inset-0
// z-90 modal over the z-30 build sheet, so dynamic
// build-sheet placement would "fix" intended layering.
// The proven defect is diagnostic semantics instead:
// buildCardOverlap measured the tab strip by its RAW
// rect (no viewport/ancestor clipping, unlike cards),
// and report.ok ignored palaceTabs.maxIntersectionArea,
// so a positive strip x card intersection could still
// read as a general ok:true success. Fix: clip the
// strip exactly like a card, classify a positive
// intersection as intended modal overlap (never a
// general success), and fail closed when the strip
// cannot be measured. No CSS, no placement change.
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
ok('version at least V3.2628', num(GAME_VERSION) >= 2628,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32628-palace-tabs-measure-semantics-test.ts'"));

// --- fake DOM (same law as v32619/v32626) --------------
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
    if (sel.startsWith('[') && sel.endsWith(']'))
      return sel.slice(1, -1) in this.attrs;
    return false;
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
  throwFor: FakeEl | null = null;
  defaultView = {
    innerWidth: 390, innerHeight: 844,
    getComputedStyle: (el: FakeEl) => {
      if (this.throwFor && el === this.throwFor)
        throw new Error('unreadable overflow');
      return el.style;
    },
  };
  constructor() { super({ x: 0, y: 0, width: 390, height: 844 }); }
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
    hits.reverse();
    if (this.cover) {
      const r = this.cover.rect;
      if (x >= r.x && x < r.x + r.width &&
          y >= r.y && y < r.y + r.height) hits.unshift(this.cover);
    }
    return hits;
  }
}

// Card 300x92 at (20,300), centre (170,346) own.
function scene() {
  const doc = new FakeDoc();
  const card = doc.add(new FakeEl(
    { x: 20, y: 300, width: 300, height: 92 },
    { 'data-build-card': 'theme0' }));
  card.add(new FakeEl({ x: 70, y: 300, width: 250, height: 56 },
    { 'data-build-card-touch': 'select' }));
  card.add(new FakeEl({ x: 26, y: 306, width: 44, height: 44 },
    { 'data-build-card-touch': 'info' }));
  return doc;
}
const measure = (doc: FakeDoc, w = 390, h = 844) =>
  measureBuildCardOverlap(doc as any, { width: w, height: h });

// 1. Palace closed: no strip, general ok stands.
{
  const r: any = measure(scene());
  ok('1 palace closed -> null, ok',
    r.palaceTabs === null && r.ok === true,
    JSON.stringify(r.palaceTabs));
}
// 2. Strip clear of card: measured, no overlap, ok.
{
  const doc = scene();
  doc.add(new FakeEl({ x: 20, y: 120, width: 350, height: 54 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc);
  ok('2 strip clear -> measured none, ok',
    r.palaceTabs?.measured === true &&
    r.palaceTabs?.overlapKind === 'none' &&
    r.palaceTabs?.maxIntersectionArea === 0 && r.ok === true,
    JSON.stringify(r.palaceTabs));
}
// 3. Strip over card edge, centre still own: positive
//    intersection is intended modal overlap, NOT ok.
{
  const doc = scene();
  doc.add(new FakeEl({ x: 0, y: 300, width: 390, height: 46 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc);
  ok('3 modal overlap classified, not general ok',
    r.cards[0].centreHit === 'own' &&
    r.palaceTabs?.maxIntersectionArea === 300 * 46 &&
    r.palaceTabs?.overlapKind === 'modal-intended' &&
    r.ok === false,
    JSON.stringify(r.palaceTabs));
}
// 4. Strip clipped by viewport: raw rect extends past
//    the right edge; only the paintable part counts.
//    Card paintable x 20..320; strip raw x 300..700,
//    viewport clips to 300..390, overlap x 300..320.
{
  const doc = scene();
  doc.add(new FakeEl({ x: 300, y: 300, width: 400, height: 46 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc);
  ok('4 strip viewport-clipped before intersecting',
    r.palaceTabs?.visibleRect?.x === 300 &&
    r.palaceTabs?.visibleRect?.width === 90 &&
    r.palaceTabs?.maxIntersectionArea === 20 * 46,
    JSON.stringify(r.palaceTabs));
}
// 5. Strip clipped by a clipping ancestor: ancestor
//    y 346..600 clips strip y 300..392 to 346..392,
//    overlap with card y 300..392 is 46 high, not 92.
{
  const doc = scene();
  const curtain = doc.add(new FakeEl(
    { x: 0, y: 346, width: 390, height: 254 },
    {}, ['visible', 'hidden']));
  curtain.add(new FakeEl(
    { x: 0, y: 300, width: 390, height: 92 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc);
  ok('5 strip ancestor-clipped before intersecting',
    r.palaceTabs?.visibleRect?.y === 346 &&
    r.palaceTabs?.visibleRect?.height === 46 &&
    r.palaceTabs?.maxIntersectionArea === 300 * 46,
    JSON.stringify(r.palaceTabs));
}
// 6. Strip fully offscreen: measured, paints nothing,
//    no overlap, ok stands.
{
  const doc = scene();
  doc.add(new FakeEl({ x: 0, y: 900, width: 390, height: 46 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc);
  ok('6 strip offscreen -> measured, visibleRect null, ok',
    r.palaceTabs?.measured === true &&
    r.palaceTabs?.visibleRect === null &&
    r.palaceTabs?.maxIntersectionArea === 0 && r.ok === true,
    JSON.stringify(r.palaceTabs));
}
// 7. Strip overflow unreadable: fail closed —
//    unmeasured, never a general ok.
{
  const doc = scene();
  const curtain = doc.add(new FakeEl(
    { x: 0, y: 200, width: 390, height: 400 }));
  curtain.add(new FakeEl(
    { x: 0, y: 300, width: 390, height: 46 },
    { 'data-palace-tabs': '' }));
  doc.throwFor = curtain;
  const r: any = measure(doc);
  ok('7 unreadable strip overflow -> unmeasured, not ok',
    r.palaceTabs?.measured === false && r.ok === false,
    JSON.stringify(r.palaceTabs));
}
// 8. Landscape modal overlap: same semantics.
{
  const doc = scene();
  doc.add(new FakeEl({ x: 0, y: 346, width: 844, height: 46 },
    { 'data-palace-tabs': '' }));
  const r: any = measure(doc, 844, 390);
  ok('8 landscape modal overlap not ok',
    r.palaceTabs?.maxIntersectionArea === 300 * 44 &&
    r.palaceTabs?.overlapKind === 'modal-intended' &&
    r.ok === false,
    JSON.stringify(r.palaceTabs));
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
