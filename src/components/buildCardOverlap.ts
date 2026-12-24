/**
 * V3.2616 — diagnostic DOM guard for build-card overlap.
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
 * elementsFromPoint at each fully-visible card centre
 * resolves to that same card (nothing painted over it).
 * Cards clipped by the scroll sheet are still measured
 * for intersection/touch, but their centre hit is
 * reported 'clipped', never counted as covered — normal
 * scroll clipping is not an overlap defect.
 * Purely local, zero requests, nothing player-visible.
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
  touchTargets: BuildCardTouchTarget[];
  /** 'own' | 'covered' | 'clipped' (centre not fully visible) */
  centreHit: 'own' | 'covered' | 'clipped';
  coveredBy: string | null;
}

export interface BuildCardOverlapReport {
  viewport: { width: number; height: number };
  cards: BuildCardMeasurement[];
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
    const fullyVisible =
      rect.x >= -0.5 && rect.y >= -0.5 &&
      rect.x + rect.width <= viewport.width + 0.5 &&
      rect.y + rect.height <= viewport.height + 0.5 &&
      rect.width > 0 && rect.height > 0;
    let centreHit: BuildCardMeasurement['centreHit'] = 'clipped';
    let coveredBy: string | null = null;
    if (fullyVisible &&
        typeof root.elementsFromPoint === 'function') {
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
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
        coveredBy = topCard
          ? `card:${topCard.getAttribute('data-build-card')}`
          : top
            ? `${top.tagName.toLowerCase()}` +
              (top.getAttribute('data-ui')
                ? `[data-ui=${top.getAttribute('data-ui')}]` : '')
            : null;
      }
    }
    return { id, rect, touchTargets, centreHit, coveredBy };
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

  return {
    viewport,
    cards,
    intersections,
    maxIntersectionArea: intersections.reduce(
      (m, x) => Math.max(m, x.area), 0),
    smallTouchTargets,
    coveredCentres,
    ok: cards.length > 0 && intersections.length === 0 &&
      smallTouchTargets.length === 0 &&
      coveredCentres.length === 0,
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
