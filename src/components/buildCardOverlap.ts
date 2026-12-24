/**
 * V3.2616 — diagnostic DOM guard for build-card overlap.
 * V3.2619 — scroll clipping: the visible region is the
 * card rect intersected with the viewport and every
 * clipping ancestor, axis by axis (see below).
 * V3.2626 — palace tab strip x card intersection with
 * actual rects, coveredBy names the strip/tab.
 * V3.2628 — measurement semantics (ChatGPT audit): the
 * palace overlay is an intended z-90 modal over the
 * z-30 build sheet, so a strip x card intersection is
 * intended modal overlap, never a general ok. The
 * strip is clipped exactly like a card (viewport +
 * clipping ancestors) before intersecting, and an
 * unmeasurable strip fails closed instead of ok.
 *
 * The reported build-card overlap root was never proven
 * live, so no CSS changes ship on a guess (HOLD). This
 * module only measures: every build card carries
 * data-build-card and its primary touch targets carry
 * data-build-card-touch (BuildDock). A live session runs
 * window.__noorBuildCardOverlap() with the category open
 * and again after scrolling, in portrait and landscape,
 * and reads back exact rects instead of eyeballing.
 *
 * Acceptance the report encodes: pairwise card
 * intersection area 0, every touch target >= 44x44, and
 * elementsFromPoint at each visible card centre
 * resolves to that same card (nothing painted over it).
 * A card's visible region is its rect intersected with
 * the viewport and every clipping ancestor (overflow
 * hidden/clip/auto/scroll), axis by axis. Centre
 * outside that region is 'clipped' and is never
 * hit-tested or counted as covered — normal scroll
 * clipping is not an overlap defect. Centre inside it
 * is hit-tested even when the card is partly clipped.
 * Assumes cards in normal flow (no fixed/absolute
 * escape, contain:paint, clip-path or clip margin in
 * the card path). Purely local, zero requests, nothing
 * player-visible.
 */
export interface BuildCardRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuildCardTouchTarget extends BuildCardRect {
  kind: string;
}

export interface BuildCardMeasurement {
  id: string;
  rect: BuildCardRect;
  /** Card rect ∩ viewport ∩ clipping ancestors, or
   *  null when nothing of the card can paint. */
  visibleRect: BuildCardRect | null;
  touchTargets: BuildCardTouchTarget[];
  /** 'own' | 'covered' | 'clipped' (centre not visible) */
  centreHit: 'own' | 'covered' | 'clipped';
  coveredBy: string | null;
}

export interface PalaceTabsMeasurement {
  rect: BuildCardRect;
  /** Strip rect ∩ viewport ∩ clipping ancestors, or
   *  null when nothing of the strip can paint (or it
   *  could not be measured — see `measured`). */
  visibleRect: BuildCardRect | null;
  /** False when overflow/hit-testing was unreadable:
   *  the strip is unmeasured, never a general ok. */
  measured: boolean;
  /** Strip visibleRect ∩ each card's visibleRect. */
  intersections: Array<{ card: string; area: number }>;
  maxIntersectionArea: number;
  /** Positive area is the intended z-90 modal curtain
   *  over the build sheet, classified — not a defect
   *  and not a general success either. */
  overlapKind: 'none' | 'modal-intended';
}

export interface BuildCardOverlapReport {
  viewport: { width: number; height: number };
  cards: BuildCardMeasurement[];
  /** Palace offices tab strip over the build sheet, or
   *  null when the palace modal is closed (V3.2626). */
  palaceTabs: PalaceTabsMeasurement | null;
  intersections: Array<{ a: string; b: string; area: number }>;
  maxIntersectionArea: number;
  smallTouchTargets: Array<{
    card: string; kind: string; width: number; height: number;
  }>;
  coveredCentres: Array<{ card: string; coveredBy: string | null }>;
  ok: boolean;
}

export function rectIntersectionArea(
  a: BuildCardRect, b: BuildCardRect,
): number {
  const w = Math.min(a.x + a.width, b.x + b.width) -
    Math.max(a.x, b.x);
  const h = Math.min(a.y + a.height, b.y + b.height) -
    Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

const toRect = (el: Element): BuildCardRect => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, width: r.width, height: r.height };
};

const CLIPPING_OVERFLOW = new Set(
  ['hidden', 'clip', 'auto', 'scroll']);

/** Padding box of an ancestor: the region its overflow
 *  actually clips descendants to. */
const clipRectOf = (el: Element): BuildCardRect => {
  const r = toRect(el);
  const anyEl = el as any;
  const left = Number(anyEl.clientLeft) || 0;
  const top = Number(anyEl.clientTop) || 0;
  const width = Number(anyEl.clientWidth);
  const height = Number(anyEl.clientHeight);
  // client* are unscaled layout units; the rect is in
  // viewport units. Scale by the transform ratio so a
  // panel-rise scale(0.985) ancestor clips where it
  // actually paints, border and scrollbar excluded.
  const offsetWidth = Number(anyEl.offsetWidth);
  const offsetHeight = Number(anyEl.offsetHeight);
  const scaleX = offsetWidth > 0 ? r.width / offsetWidth : 1;
  const scaleY = offsetHeight > 0 ? r.height / offsetHeight : 1;
  return {
    x: r.x + left * scaleX,
    y: r.y + top * scaleY,
    width: Number.isFinite(width) && width > 0
      ? width * scaleX : Math.max(0, r.width - left * scaleX),
    height: Number.isFinite(height) && height > 0
      ? height * scaleY : Math.max(0, r.height - top * scaleY),
  };
};

const overflowOf = (root: Document, el: Element) => {
  try {
    const view = root.defaultView as any;
    const style = view?.getComputedStyle?.(el) ??
      (el as any).style;
    return {
      x: String(style?.overflowX ?? 'visible'),
      y: String(style?.overflowY ?? 'visible'),
    };
  } catch {
    // Unreadable overflow is unknown, never visible:
    // the caller fails closed (V3.2620 audit gap).
    return null;
  }
};

/** Where an element can actually paint: its rect cut
 *  by the viewport and by every clipping ancestor,
 *  each axis judged by that axis's overflow alone.
 *  `measured` separates "paints nothing" (rect null,
 *  measured) from "overflow unreadable" (unmeasured,
 *  fail closed) — V3.2628 strip semantics. */
function visibleRectState(
  root: Document,
  el: Element,
  rect: BuildCardRect,
  viewport: { width: number; height: number },
): { rect: BuildCardRect | null; measured: boolean } {
  let left = Math.max(rect.x, 0);
  let top = Math.max(rect.y, 0);
  let right = Math.min(rect.x + rect.width, viewport.width);
  let bottom = Math.min(rect.y + rect.height, viewport.height);
  let ancestor = (el as any).parentElement as Element | null;
  while (ancestor) {
    const overflow = overflowOf(root, ancestor);
    if (!overflow) return { rect: null, measured: false };
    if (CLIPPING_OVERFLOW.has(overflow.x) ||
        CLIPPING_OVERFLOW.has(overflow.y)) {
      const clip = clipRectOf(ancestor);
      if (CLIPPING_OVERFLOW.has(overflow.x)) {
        left = Math.max(left, clip.x);
        right = Math.min(right, clip.x + clip.width);
      }
      if (CLIPPING_OVERFLOW.has(overflow.y)) {
        top = Math.max(top, clip.y);
        bottom = Math.min(bottom, clip.y + clip.height);
      }
    }
    ancestor = (ancestor as any).parentElement as Element | null;
  }
  if (right <= left || bottom <= top)
    return { rect: null, measured: true };
  return {
    rect: { x: left, y: top, width: right - left,
      height: bottom - top },
    measured: true,
  };
}

export function cardVisibleRect(
  root: Document,
  el: Element,
  rect: BuildCardRect,
  viewport: { width: number; height: number },
): BuildCardRect | null {
  return visibleRectState(root, el, rect, viewport).rect;
}

export function measureBuildCardOverlap(
  root: Document,
  viewport: { width: number; height: number } = {
    width: root.defaultView?.innerWidth ?? 0,
    height: root.defaultView?.innerHeight ?? 0,
  },
): BuildCardOverlapReport {
  const cardEls = Array.from(
    root.querySelectorAll('[data-build-card]'));
  const cards: BuildCardMeasurement[] = cardEls.map((el) => {
    const id = el.getAttribute('data-build-card') ?? '';
    const rect = toRect(el);
    const touchEls = [
      ...(el.matches('[data-build-card-touch]') ? [el] : []),
      ...Array.from(el.querySelectorAll('[data-build-card-touch]')),
    ];
    const touchTargets = touchEls.map((t) => ({
      kind: t.getAttribute('data-build-card-touch') ?? '',
      ...toRect(t),
    }));
    // Fail closed: without computed overflow or hit
    // testing the centre is unmeasured, never guessed.
    const canMeasure =
      typeof (root.defaultView as any)?.getComputedStyle ===
        'function' &&
      typeof root.elementsFromPoint === 'function';
    const visibleRect = canMeasure &&
        rect.width > 0 && rect.height > 0
      ? cardVisibleRect(root, el, rect, viewport)
      : null;
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    // Half-open [left, right) x [top, bottom): a centre
    // exactly on the clip edge does not paint there.
    const centreVisible = visibleRect !== null &&
      cx >= visibleRect.x &&
      cx < visibleRect.x + visibleRect.width &&
      cy >= visibleRect.y &&
      cy < visibleRect.y + visibleRect.height;
    let centreHit: BuildCardMeasurement['centreHit'] = 'clipped';
    let coveredBy: string | null = null;
    if (centreVisible) {
      const stack = root.elementsFromPoint(cx, cy);
      // The topmost hit must BE this card or inside it.
      // Searching the stack for the first card would call
      // a card "own" even under an overlay, because the
      // covered card still appears lower in the stack.
      const topHit = stack[0];
      const topCard = topHit?.closest?.('[data-build-card]');
      if (topHit && (topHit === el || el.contains(topHit))) {
        centreHit = 'own';
      } else {
        centreHit = 'covered';
        const top = stack[0];
        const topTab = top?.closest?.('[data-palace-tab]');
        const topStrip = top?.closest?.('[data-palace-tabs]');
        coveredBy = topCard
          ? `card:${topCard.getAttribute('data-build-card')}`
          : topTab
            ? `palace-tab:${topTab.getAttribute('data-palace-tab')}`
            : topStrip
              ? 'palace-tabs'
              : top
                ? `${top.tagName.toLowerCase()}` +
                  (top.getAttribute('data-ui')
                    ? `[data-ui=${top.getAttribute('data-ui')}]` : '')
                : null;
      }
    }
    return { id, rect, visibleRect, touchTargets,
      centreHit, coveredBy };
  });

  const intersections: BuildCardOverlapReport['intersections'] = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const area = rectIntersectionArea(cards[i].rect, cards[j].rect);
      if (area > 0) {
        intersections.push(
          { a: cards[i].id, b: cards[j].id, area });
      }
    }
  }
  const smallTouchTargets = cards.flatMap((c) =>
    c.touchTargets
      .filter((t) => t.width < 43.5 || t.height < 43.5)
      .map((t) => ({ card: c.id, kind: t.kind,
        width: t.width, height: t.height })));
  const coveredCentres = cards
    .filter((c) => c.centreHit === 'covered')
    .map((c) => ({ card: c.id, coveredBy: c.coveredBy }));

  // V3.2626: palace tab strip x build cards, actual
  // rects. Intersection is against the paintable
  // visibleRect only — a card part clipped by its
  // sheet paints nothing there to overlap.
  // V3.2628: the strip itself is clipped the same way
  // (its raw rect over-counted past viewport/ancestor
  // edges), a positive area is classified intended
  // modal overlap, and an unreadable strip is
  // unmeasured — none of those read as general ok.
  const stripEl = root.querySelectorAll('[data-palace-tabs]')[0];
  let palaceTabs: PalaceTabsMeasurement | null = null;
  if (stripEl) {
    const rect = toRect(stripEl);
    const canMeasure =
      typeof (root.defaultView as any)?.getComputedStyle ===
        'function' &&
      typeof root.elementsFromPoint === 'function';
    const stripState = canMeasure &&
        rect.width > 0 && rect.height > 0
      ? visibleRectState(root, stripEl, rect, viewport)
      : { rect: null, measured: false };
    const tabIntersections = stripState.rect
      ? cards
        .filter((c) => c.visibleRect !== null)
        .map((c) => ({
          card: c.id,
          area: rectIntersectionArea(
            stripState.rect!, c.visibleRect!),
        }))
        .filter((x) => x.area > 0)
      : [];
    const maxIntersectionArea = tabIntersections.reduce(
      (m, x) => Math.max(m, x.area), 0);
    palaceTabs = {
      rect,
      visibleRect: stripState.rect,
      measured: stripState.measured,
      intersections: tabIntersections,
      maxIntersectionArea,
      overlapKind: maxIntersectionArea > 0
        ? 'modal-intended' : 'none',
    };
  }

  return {
    viewport,
    cards,
    palaceTabs,
    intersections,
    maxIntersectionArea: intersections.reduce(
      (m, x) => Math.max(m, x.area), 0),
    smallTouchTargets,
    coveredCentres,
    // An all-clipped report verified nothing: ok needs
    // at least one centre actually hit-tested own.
    // V3.2628: a present palace strip must be measured
    // with zero intersection — intended modal overlap
    // and unmeasured strips are not general success.
    ok: cards.length > 0 &&
      cards.some((c) => c.centreHit === 'own') &&
      intersections.length === 0 &&
      smallTouchTargets.length === 0 &&
      coveredCentres.length === 0 &&
      (palaceTabs === null ||
        (palaceTabs.measured &&
          palaceTabs.maxIntersectionArea === 0)),
  };
}

declare global {
  interface Window {
    __noorBuildCardOverlap?: () => BuildCardOverlapReport;
  }
}

/** Expose the measurement for live sessions (Instinct /
 *  owner device). Idempotent; no player-visible effect. */
export function installBuildCardOverlapDiagnostic(): void {
  if (typeof window === 'undefined') return;
  window.__noorBuildCardOverlap = () =>
    measureBuildCardOverlap(document);
}
