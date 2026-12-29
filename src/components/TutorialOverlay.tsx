// V3.1415 — tutorial program face (Ahmed order): the advisor
// character appears with a speech box, a pulsing glow ring lights
// the explained place, فهمت/التالي claims the light gold grant by
// press, تخطي leaves without reward, إعادة restarts teaching
// (rewards never re-grant). Light CSS/WebAudio only — no heavy
// assets on the phone. The advisor's face stays covered by the
// Arab keffiyeh, as everywhere in the game.
import { useEffect, useRef, useState } from 'react';
import {
  TUTORIAL_MAIN_STEPS, tutorialStepById, practiceDone, guideSteps,
  loadTutorialProgress, saveTutorialProgress, tutorialAdvance,
  tutorialSkipChapter, tutorialResumeIndex, tutorialStepContextLabel,
  tutorialPracticeHintAr, tutorialCardPlacement,
  tutorialCardPanelSuspended, tutorialArrowSide,
  tutorialArrowCenterX,
  tutorialObstacleRects, tutorialSafeTop,
  filterOccludedProtectedRects,
  tutorialReactionAr, clampGlowRing, tutorialBeats,
  currentTutorialBeat, tutorialIdleHint, tutorialOffscreenHint,
  TUTORIAL_CELEBRATION_MS, tutorialPressOutcome,
  tutorialPresentedBaseline, tutorialLiveCelebrationDue,
  tutorialBeatReactionAr, tutorialUsePressCounts,
  tutorialTargetKey, tutorialGuideAction,
  tutorialGuideRouteKeys, pickTypedGlowTarget,
  tutorialSearchWordCounts,
} from '../game/tutorial';

function softChime(muted = false) {
  if (muted) return;
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch { /* sound is decoration, never a blocker */ }
}

export function TutorialOverlay({ identity, active, presented = false,
  onClaim, onClose,
  jitStepId = null, buildingThemes = [], muted = false,
  practiceFlags = [], replay = false, claimedIds = [],
  playerLevel = 1, onUse,
  onOptionsOpenChange, optionsCloseSignal = 0,
  buildSheetOpen = false, openBuildCategory,
  activeBuildTheme, markKind = 'blue', getMarkRect, onGuidePlace }: {
  active: boolean;
  /** V3.2339: lesson armed/presented even while a panel
   *  gate hides the card — baseline captures at arming. */
  presented?: boolean;
  onClaim: (stepId: string) => void;
  onClose: () => void;
  /** V3.1416: single just-in-time step (first open of its place). */
  jitStepId?: string | null;
  /** V3.1416: standing building themes, for real practice. */
  buildingThemes?: string[];
  /** Respect the player's sound mute. */
  muted?: boolean;
  /** V3.1418: verified action flags, for practical learning. */
  practiceFlags?: string[];
  /** V3.1418: guide replay of one explanation; never advances
   *  progress, reward still once forever. */
  replay?: boolean;
  /** V3.1424: claimed steps promise no gift again on replay. */
  claimedIds?: string[];
  /** V3.1460: locked practice names its opening level. */
  playerLevel?: number;
  /** V3.2066: latch a real micro-use inside the place. */
  onUse?: (flag: string) => void;
  /** V3.2295: App owns Escape; report visible options. */
  onOptionsOpenChange?: (open: boolean) => void;
  optionsCloseSignal?: number;
  /** V3.2324: phone build sheet open — card compacts to
   *  title + beat chips + buttons so it fits the free
   *  band instead of covering the goals chip. */
  buildSheetOpen?: boolean;
  /** V3.2488: live open build category (raw, not
   *  narrow-gated) — beats stay truthful when the
   *  sheet closes; undefined keeps flag law. */
  openBuildCategory?: string | null;
  /** V3.2504: live placement theme — cancelling
   *  placement returns beats to choose/open instead
   *  of ordering a blue mark that no longer exists. */
  activeBuildTheme?: string | null;
  /** V3.2518: real mark kind for place text. */
  markKind?: 'blue' | 'yellow' | null;
  getMarkRect?: () => { x: number; y: number } | null;
  /** V3.2486: guide press on a place beat flies the
   *  camera to the real blue mark (App owns camera). */
  onGuidePlace?: (theme?: string) => void;
  /** V3.2538: progress bucket identity ('guest' | 'uid:<uid>');
   *  explicit at every read/write so a late timer write lands
   *  in its owner's bucket even after an identity switch. */
  identity: string;
}) {
  const [index, setIndex] = useState(() => {
    const p = loadTutorialProgress(identity);
    // V3.1443: resume past main lessons already taught early.
    return tutorialResumeIndex(p?.index ?? 0, p?.seen ?? [], claimedIds);
  });
  const [waiting, setWaiting] = useState(false);
  // V3.2324: compact while waiting for practice OR while
  // the build sheet the lesson sent the player to is
  // open. Sheet-open is a dock press, never the فهمت
  // press, so فهمت never jumps under the thumb.
  const compact = waiting || buildSheetOpen;
  // V3.2340 Instinct landscape: full card (243) in the
  // 78..326 band left 4.7px above the dock and covered
  // the goals chip. Short landscape keeps title, two
  // explanation lines, beats and buttons; dots, reaction,
  // idle hint and options yield until portrait returns.
  const [shortLandscape, setShortLandscape] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 1023.5px) and (max-height: 500px)').matches);
  useEffect(() => {
    const mq = window.matchMedia(
      '(max-width: 1023.5px) and (max-height: 500px)');
    const onChange = (e: MediaQueryListEvent) =>
      setShortLandscape(e.matches);
    mq.addEventListener('change', onChange);
    setShortLandscape(mq.matches);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [confirmSkipAll, setConfirmSkipAll] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [ring, setRing] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  // V3.2067: offscreen/hidden target still gets direction.
  const [offHint, setOffHint] = useState<{ dir: string; textAr: string } | null>(null);
  // V3.2063: card placement measured against open menus.
  const [place, setPlace] = useState<{ x: number; y: number } | null>(null);
  // V3.2750 slice 9: card suspended while zero overlap
  // with the Inspector sheet is impossible; the glow
  // ring stays, the card returns when the sheet closes.
  const [cardSuspended, setCardSuspended] = useState(false);
  const lastCardSizeRef = useRef<{ w: number; h: number } | null>(null);
  const [reaction, setReaction] = useState<'idle'|'waiting'|'premature'|'done'>('idle');
  const [celebrating, setCelebrating] = useState(false);
  const [shaking, setShaking] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  // V3.2486: cached ring element for per-frame pulse
  // tracking (one rect read, no DOM scan per frame).
  const ringTargetRef = useRef<HTMLElement | null>(null);
  const getMarkRectRef = useRef(getMarkRect);
  getMarkRectRef.current = getMarkRect;
  const scrolledBeatRef = useRef('');
  const celebrateTimer = useRef<number | null>(null);
  const baselineDone = useRef<boolean | null>(null);
  const step = jitStepId ? tutorialStepById(jitStepId) : TUTORIAL_MAIN_STEPS[index];
  // V3.2579: while the card is visible, modal panels
  // under lg reserve a real band below themselves
  // (index.css) — placement alone had 12px under the
  // settings panel for a 68px card, so it covered
  // settings text, bottom nav and the stamp live.
  useEffect(() => {
    if (!active || !step) return;
    document.documentElement.dataset.tutorialActive = 'true';
    return () => {
      delete document.documentElement.dataset.tutorialActive;
    };
  }, [active, step]);
  // V3.2065: build steps walk open -> choose card -> place;
  // the glow rings the current beat's real place.
  const beats = step ? tutorialBeats(step, buildingThemes, practiceFlags, playerLevel, replay, openBuildCategory, activeBuildTheme, markKind) : [];
  const beat = currentTutorialBeat(beats);
  const beatTargetAr = beat ? beat.targetAr : step?.targetAr ?? '';
  // V3.2485: exact typed element first; Arabic label
  // matching is fallback only for panel beats whose
  // place publishes no data-tutorial-target yet.
  const beatTargetKey = beat ? tutorialTargetKey(beat.target)
    // V3.2490: welcome has no beats; ring the typed
    // treasury gold door, never an Arabic substring.
    : step?.id === 'welcome-treasury'
      ? 'panel:welcome-treasury' : '';
  // V3.2501 Instinct V3.2497 regression: reveal-only
  // guide pressed twice, door never opened. Guide
  // law: open the DOOR beat itself (progress from
  // the real opened state), open route doors before
  // a card/use target, scroll to the card, fly to
  // the mark — never choose/use/place/claim/spend.
  // V3.2495: computed-invisible law — display/
  // visibility/opacity/aria-hidden on the element or
  // any ancestor means the player cannot see it, so
  // it never rings and the guide never presses it.
  const isShownEl = (el: HTMLElement) => {
    for (let n: HTMLElement | null = el; n;
      n = n.parentElement) {
      if (n.getAttribute('aria-hidden') === 'true')
        return false;
      const cs = getComputedStyle(n);
      if (cs.display === 'none' ||
        cs.visibility === 'hidden' ||
        cs.visibility === 'collapse' ||
        parseFloat(cs.opacity) === 0) return false;
    }
    return true;
  };
  const pressGuideTarget = () => {
    const action = tutorialGuideAction(beat);
    if (action === 'none' || !beat) return;
    if (action === 'fly-place') {
      onGuidePlace?.(beat.target.kind === 'place'
        ? beat.target.theme : undefined); return;
    }
    const usable = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 &&
        !(el as HTMLButtonElement).disabled &&
        el.getAttribute('aria-disabled') !== 'true' &&
        isShownEl(el);
    };
    const findTarget = (): HTMLElement | undefined => {
      const typedEls = [...document.querySelectorAll(
        `[data-tutorial-target="${beatTargetKey}"]`)] as HTMLElement[];
      // V3.2491: reveal the shown twin, never first
      // clipped/covered twin in DOM order.
      const visibleFraction = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        const sx = Math.min(r.right, window.innerWidth) -
          Math.max(r.left, 0);
        const sy = Math.min(r.bottom, window.innerHeight) -
          Math.max(r.top, 0);
        return sx > 0 && sy > 0
          ? (sx / r.width) * (sy / r.height) : 0;
      };
      const direct = typedEls.filter(usable)
        .sort((a, b) => visibleFraction(b) -
          visibleFraction(a))
        .find((el) => visibleFraction(el) >= 0.25);
      // V3.2496 typed-only: absent typed element =
      // no text-substring twin; guide opens routes.
      return direct;
    };
    const clickedRoutes = new Set<string>();
    const attempt = (tries: number) => {
      const el = findTarget();
      if (el) {
        // V3.2501: door beat — guide opens the door
        // itself, never toggles an expanded door shut.
        // Card/use beats only reveal; the player's own
        // press on the glowing card/control advances.
        if (action === 'open-door' &&
            el.getAttribute('aria-expanded') !== 'true') {
          el.click();
        } else {
          el.scrollIntoView({ block: 'center' });
        }
        return;
      }
      // V3.2492: typed target exists but off-screen
      // (card below sheet fold) and its route is
      // already open — scroll the card itself,
      // never fall through to the menu pill.
      const typedOff = [...document.querySelectorAll<HTMLElement>(
        `[data-tutorial-target="${beatTargetKey}"]`)]
        .find((n) => usable(n));
      const routeKeys = tutorialGuideRouteKeys(step?.id ?? '', beat);
      if (typedOff && routeKeys.length && routeKeys.every((k) =>
        [...document.querySelectorAll<HTMLElement>(
          `[data-tutorial-target="${k}"]`)]
          .some((n) => n.getAttribute('aria-expanded') === 'true'))) {
        typedOff.scrollIntoView({ block: 'center' });
        // V3.2502 team audit: bank door below the
        // palace fold scrolled and returned, needing
        // a second guide press. Door beat clicks in
        // the same press, aria-expanded read fresh.
        if (action === 'open-door' &&
            typedOff.getAttribute('aria-expanded') !== 'true') {
          typedOff.click();
        }
        return;
      }
      if (tries <= 0 || !step) return;
      // Route doors before the target, chained in
      // one guide press (bank: palace -> bank door;
      // choose: category sheet). Never toggle an
      // expanded door shut, never re-click a route.
      const routeKey = tutorialGuideRouteKeys(step.id, beat)
        .find((k) => !clickedRoutes.has(k) &&
          [...document.querySelectorAll<HTMLElement>(
            `[data-tutorial-target="${k}"]`)]
            .some((n) => usable(n) &&
              n.getAttribute('aria-expanded') !== 'true'));
      const route = routeKey
        ? [...document.querySelectorAll<HTMLElement>(
            `[data-tutorial-target="${routeKey}"]`)]
            .find((n) => usable(n) &&
              n.getAttribute('aria-expanded') !== 'true')
        // V3.2502 team audit: use door inside the
        // folded strip — routeKeys non-empty blocked
        // this fallback and the guide was dead. No
        // usable route: unfold pill/show-bar first,
        // next attempt chains the route door.
        : [...document.querySelectorAll<HTMLElement>(
            '[aria-label="إظهار الشريط"],[data-ui="menu-pill"]')]
            .find((n) => usable(n) &&
              n.getAttribute('aria-expanded') !== 'true' &&
              !clickedRoutes.has(n.getAttribute('aria-label') ??
                n.getAttribute('data-ui') ?? ''));
      if (!route) return;
      clickedRoutes.add(routeKey ??
        route.getAttribute('aria-label') ??
        route.getAttribute('data-ui') ?? '');
      route.click();
      window.setTimeout(() => attempt(tries - 1), 380);
    };
    attempt(4);
  };
  // V3.2070 «مفيش ديناميكية»: completing a beat reacts live —
  // advisor line changes to name the next beat + light chime.
  const beatDoneCount = beats.filter((b) => b.done).length;
  const beatReaction = tutorialBeatReactionAr(beats);
  const prevBeatDone = useRef<{ stepId: string; count: number } | null>(null);
  useEffect(() => {
    if (!active || !step) return;
    const prev = prevBeatDone.current;
    prevBeatDone.current = { stepId: step.id, count: beatDoneCount };
    if (!prev || prev.stepId !== step.id ||
        beatDoneCount <= prev.count || celebrating) return;
    // Final beat: the celebration effect owns the finish.
    if (!beatReaction) return;
    setReaction('waiting');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, step?.id, beatDoneCount]);
  const timer = useRef<number | null>(null);
  // V3.2066: idle clock + escalating hint; any real press
  // resets it, a stuck player is never left in silence.
  const [idleMs, setIdleMs] = useState(0);
  const lastAct = useRef(Date.now());
  const idleHint = step ? tutorialIdleHint(step, beats, idleMs) : null;
  // V3.2290: reopening the same step restarts the
  // clock — closed time is not player idleness, so
  // active joins the reset law beside step/beat.
  useEffect(() => { lastAct.current = Date.now(); setIdleMs(0); },
    [active, step?.id, beat?.id]);
  useEffect(() => {
    if (!active) return;
    // V3.2291: stamp-only reset left «اضغط دلوقتي» +
    // strong pulse up to 1s after acting. Clear the
    // shown hint on release/key — clearing on
    // pointerdown would shrink the top-anchored card
    // and shift «فهمت» out from under the press.
    const act = () => { lastAct.current = Date.now(); };
    const clear = () => {
      lastAct.current = Date.now(); setIdleMs(0);
    };
    window.addEventListener('pointerdown', act);
    window.addEventListener('pointerup', clear);
    window.addEventListener('pointercancel', clear);
    window.addEventListener('keydown', clear);
    const t = window.setInterval(
      () => setIdleMs(Date.now() - lastAct.current), 1000);
    return () => { window.removeEventListener('pointerdown', act);
      window.removeEventListener('pointerup', clear);
      window.removeEventListener('pointercancel', clear);
      window.removeEventListener('keydown', clear);
      window.clearInterval(t); };
  }, [active]);
  // V3.2295: Escape folds the ⋯ options only —
  // Instinct measured it leaving restart/skip-all
  // open. App owns the one capture Escape listener,
  // so report only VISIBLE options and fold on its
  // signal; lesson, step and rewards never move.
  const optionsVisible = active && showMore && !compact &&
    !jitStepId && !replay;
  useEffect(() => { onOptionsOpenChange?.(optionsVisible); },
    [optionsVisible, onOptionsOpenChange]);
  useEffect(() => {
    if (optionsCloseSignal <= 0) return;
    setShowMore(false);
    setConfirmRestart(false);
    setConfirmSkipAll(false);
  }, [optionsCloseSignal]);
  // V3.2066 micro-use: after the door really opened, a real
  // control press / typing inside the place finishes the use
  // beat — close/back/cancel and the tutorial itself never do.
  // V3.2084: no press finishes build-used (real selection
  // state in App does). V3.2085: no press finishes visit-used
  // either (real user camera motion in App does) — the old
  // any-click/input visit case is gone. V3.2086: no press
  // finishes search-used either — only a real non-empty
  // input event in «حقل البحث» inside the search panel
  // does; focusing the empty field or any button never do,
  // and programmatic query fills fire no input event.
  // V3.2087: no press finishes settings-used either — only
  // a real changed setting value in App does. V3.2088: no
  // press finishes bourse-used either — only selecting a
  // real traded resource card in App does. V3.2089: no
  // press finishes market-used either — only selecting a
  // really listed offer in App does. V3.2090: no press
  // finishes stock-used either — only selecting a real
  // traded resource row in App does. V3.2092: no press
  // finishes embassy-used either — only selecting a real
  // embassy/request card (or the empty-state new-embassy
  // act) in App does. V3.2093: no press finishes
  // provinces-used either — only flying to a real
  // province center from its card in App does. V3.2094:
  // no press finishes diamond-used either — only the
  // package-card press selecting a real package in
  // App does. V3.2095: no press finishes palace-used
  // either — only real office entry (openOfficeTab)
  // in App does; palace-opened is the door alone.
  // V3.2096: no press finishes satisfaction-used
  // either — only a real reason press in App does;
  // satisfaction-opened is the door alone.
  // V3.2097: no press finishes objectives-used
  // either — only a real filter switch or claim
  // press in App does; objectives-opened is the
  // door alone.
  // V3.2098: no press finishes advisor-used
  // either — only the briefing first-step button's
  // own report in App does; advisor-opened is the
  // door alone. V3.2099: no press finishes
  // notifications-used either — only a real
  // waiting-item navigate press (or the empty-state
  // safe advisor act) in App does;
  // notifications-opened is the door alone.
  // V3.2100: no press finishes worldmap-used either —
  // only a real kingdom press (or the no-others
  // «اضغط مملكتي» act) in App does; worldmap-opened
  // is the door alone. V3.2101: market-used likewise —
  // only a real offer press (or the no-offers
  // «اعرض بضاعتك للبيع» act) in App does. V3.2102:
  // no press finishes level-used either — only
  // unfolding «تفاصيل المستوى» in App does;
  // level-opened (the badge) is the door alone.
  useEffect(() => {
    if (!active || !step?.practiceFlag?.endsWith('-used') || !onUse)
      return;
    const door = step.practiceFlag.replace(/-used$/, '-opened');
    if (!practiceFlags.includes(door) ||
        practiceFlags.includes(step.practiceFlag)) return;
    const flag = step.practiceFlag;
    const hit = (e: Event) => {
      const el = e.target as HTMLElement;
      if (el.closest('[data-tutorial-overlay]')) return;
      const ctl = el.closest(
        'button,input,select,textarea,[role="button"]');
      if (!ctl) return;
      const name = `${ctl.getAttribute('aria-label') ?? ''} ${ctl.textContent ?? ''}`;
      const disabled = (ctl as HTMLButtonElement).disabled ||
        ctl.getAttribute('aria-disabled') === 'true';
      if (flag === 'search-used') {
        if (e.type !== 'input' || disabled) return;
        if (!ctl.closest('[data-search-panel]')) return;
        const value = (ctl as HTMLInputElement).value ?? '';
        if (!tutorialSearchWordCounts(
          ctl.getAttribute('aria-label') ?? '', value)) return;
        onUse(flag);
        return;
      }
      if (!tutorialUsePressCounts(flag, name, disabled)) return;
      onUse(flag);
    };
    document.addEventListener('click', hit, true);
    document.addEventListener('input', hit, true);
    return () => { document.removeEventListener('click', hit, true);
      document.removeEventListener('input', hit, true); };
  }, [active, step, practiceFlags, onUse]);
  // V3.1433: every exit resets waiting/confirm first — a step
  // left while waiting must not let the next step auto-claim
  // its gift with no press (reward by press only).
  const close = () => {
    // V3.2286: options fold on exit too — the overlay
    // stays mounted, so an expanded ⋯ pair would greet
    // the next opening unasked.
    setWaiting(false); setConfirmSkipAll(false);
    setConfirmRestart(false);
    // V3.2339: disarm clears the presented baseline, so
    // practice done while closed needs فهمت on reopen.
    baselineDone.current = null;
    setShowMore(false); onClose();
  };
  useEffect(() => {
    // V3.1444: switching the displayed step (guide replay over
    // a waiting step, or back) resets waiting/confirm — the
    // new step must not inherit waiting and auto-claim its
    // gift with no press, nor hide its text in the hint bar.
    setWaiting(false); setConfirmSkipAll(false);
    setConfirmRestart(false);
    // V3.2286: the ⋯ options pair folds on every step
    // switch — expanded restart/skip-all must not leak
    // into the next lesson's card.
    setShowMore(false);
    setReaction('idle'); setCelebrating(false); baselineDone.current = null;
    // V3.2069: a stale celebration timer must never close or
    // advance the step that replaced the celebrated one.
    if (celebrateTimer.current) {
      window.clearTimeout(celebrateTimer.current);
      celebrateTimer.current = null;
    }
  }, [step?.id, replay]);
  useEffect(() => () => {
    if (celebrateTimer.current)
      window.clearTimeout(celebrateTimer.current);
  }, []);

  // Glow ring follows the explained place (aria-label substring).
  useEffect(() => {
    if (!active || !step) { setRing(null); return; }
    const locate = () => {
      // V3.2076: a card scrolled outside its sheet keeps an
      // on-screen rect — measure the overflow ancestors' clip
      // (matching candidates only, so the 400ms scan stays
      // light) and let selection/hint/ring respect it.
      const clipOf = (el: HTMLElement) => {
        let clip: { x: number; y: number; w: number; h: number } | null = null;
        // A fixed place escapes overflow ancestors unless one
        // is its containing block (transform/filter/…); blind
        // clipping would drop legitimate fixed targets.
        let node: HTMLElement = el;
        let escaped = false;
        for (let a = el.parentElement; a; a = a.parentElement) {
          if (getComputedStyle(node).position === 'fixed')
            escaped = true;
          const cs = getComputedStyle(a);
          const containing = cs.transform !== 'none' ||
            cs.filter !== 'none' || cs.backdropFilter !== 'none' ||
            cs.perspective !== 'none' ||
            /transform|filter|perspective/.test(cs.willChange) ||
            /paint|layout|strict|content/.test(cs.contain);
          node = a;
          if (escaped && !containing) continue;
          if (containing) escaped = false;
          if (cs.overflowX === 'visible' &&
            cs.overflowY === 'visible') continue;
          const ar = a.getBoundingClientRect();
          const box = {
            x: cs.overflowX === 'visible' ? -1000000
              : ar.left + a.clientLeft,
            y: cs.overflowY === 'visible' ? -1000000
              : ar.top + a.clientTop,
            w: cs.overflowX === 'visible' ? 2000000 : a.clientWidth,
            h: cs.overflowY === 'visible' ? 2000000 : a.clientHeight };
          if (!clip) { clip = box; continue; }
          const x = Math.max(clip.x, box.x);
          const y = Math.max(clip.y, box.y);
          clip = { x, y,
            w: Math.max(0, Math.min(clip.x + clip.w, box.x + box.w) - x),
            h: Math.max(0, Math.min(clip.y + clip.h, box.y + box.h) - y) };
        }
        return clip;
      };
      // V3.2077: a place under an open modal curtain keeps
      // its rect on screen; sample elementFromPoint over the
      // visible part (matching candidates only) — a sample
      // landing on the place or its child is pressable, any
      // other layer above it is cover. The tutorial ring is
      // pointer-events-none, so it never counts as cover;
      // the tutorial card itself does when it sits on top.
      const coverOf = (el: HTMLElement,
        r: DOMRect, clip: { x: number; y: number; w: number; h: number } | null) => {
        const loX = Math.max(0, r.left, clip ? clip.x : 0);
        const hiX = Math.min(window.innerWidth, r.right,
          clip ? clip.x + clip.w : Infinity);
        const loY = Math.max(0, r.top, clip ? clip.y : 0);
        const hiY = Math.min(window.innerHeight, r.bottom,
          clip ? clip.y + clip.h : Infinity);
        if (hiX <= loX || hiY <= loY) return undefined;
        let covered = 0, total = 0;
        for (const fx of [0.25, 0.5, 0.75])
          for (const fy of [0.25, 0.5, 0.75]) {
            const hit = document.elementFromPoint(
              loX + (hiX - loX) * fx, loY + (hiY - loY) * fy);
            total++;
            if (!hit || (hit !== el && !el.contains(hit)))
              covered++;
          }
        return covered / total;
      };
      // V3.2486: typed element first — when one is
      // published there is NO aria-label text scan at
      // all (only the typed element + folded-route
      // pill/header are measured). The full text scan
      // remains only for doors with no typed publisher.
      const typedEls: HTMLElement[] = beatTargetKey &&
          beat?.target.kind !== 'place'
        ? [...document.querySelectorAll<HTMLElement>(
            `[data-tutorial-target="${beatTargetKey}"]`)]
        : [];
      // V3.2496 typed-only: measure typed element +
      // folded route pill/header, never text scan.
      const routeEls: HTMLElement[] =
        [...document.querySelectorAll<HTMLElement>(
          '[data-ui="menu-pill"],[aria-label="إظهار الشريط"]')];
      const sourceEls: HTMLElement[] = [...typedEls,
        ...routeEls.filter((e) => !typedEls.includes(e))];
      const candidates = sourceEls
        .map((n) => {
          const r = (n as HTMLElement).getBoundingClientRect();
          const label = n.getAttribute('aria-label') ?? '';
          // V3.2106: the «القائمة» pill is measured too —
          // a folded side-menu door rings it instead.
          // V3.2108: same for «إظهار الشريط» — folding
          // the header hides the pill itself too.
          const menuPill =
            n.getAttribute('data-ui') === 'menu-pill';
          const headerShow = label === 'إظهار الشريط';
          const typed = !!beatTargetKey &&
            n.getAttribute('data-tutorial-target') === beatTargetKey;
          const match = typed || menuPill || headerShow;
          const clip = match ? clipOf(n as HTMLElement) : null;
          return { el: n as HTMLElement, rect: r, label, typed,
            card: typed && beat?.target.kind === 'card',
            // V3.1446: real position + viewport, so the ring
            // never lights a place scrolled off screen.
            x: r.left, y: r.top, w: r.width, h: r.height,
            vw: window.innerWidth, vh: window.innerHeight,
            clip,
            cover: match && r.width > 0 && r.height > 0 &&
              !n.closest('[data-tutorial-overlay]')
              ? coverOf(n as HTMLElement, r, clip) : undefined,
            // V3.2081: a disabled (level-locked) card cannot
            // receive the ordered press — never ring it.
            // V3.2501: whole-card target carries
            // aria-disabled when locked.
            disabled: (n as HTMLButtonElement).disabled === true ||
              n.getAttribute('aria-disabled') === 'true',
            hidden: match ? !isShownEl(n as HTMLElement) : false,
            inSideMenu: !!n.closest('[data-ui="side-menu"]'),
            menuPill,
            inHeader: !!n.closest('header'),
            headerShow,
            insideTutorial: !!n.closest('[data-tutorial-overlay]') };
        });
      // V3.2491: typed twins obey visibility law —
      // clipped/covered first twin no longer wins.
      const typedHit = beatTargetKey
        ? pickTypedGlowTarget(candidates) : null;
      const hit = typedHit;
      // V3.2106: door folded inside the side menu —
      // ring the «القائمة» pill and name the route;
      // opening the menu moves the ring to the door.
      // V3.2108: header folded — ring «إظهار الشريط»
      // first (it hides the pill too); unfolding then
      // hands the ring to the pill or the door itself.
      const typedFolded = (where: 'inSideMenu' | 'inHeader') =>
        candidates.some((c) => c.typed && c[where] &&
          (c.w <= 0 || c.h <= 0 || c.hidden) && !c.disabled);
      const headerFallback = !hit && typedFolded('inHeader')
        ? candidates.find((c) => c.headerShow &&
            c.w > 0 && c.h > 0 && !c.hidden) ?? null
        : null;
      const fallback = headerFallback ??
        (!hit && typedFolded('inSideMenu')
          ? candidates.find((c) => c.menuPill &&
              c.w > 0 && c.h > 0 && !c.hidden) ?? null
          : null);
      const ringTarget = hit ?? fallback;
      const scrollKey = `${step.id}:${beat?.id ?? ''}:${beatTargetAr}`;
      // V3.2502: locked typed target never auto-
      // scrolls and never earns the guide hint —
      // the guide cannot press it either.
      const typedUsable = typedEls.some((n) =>
        !(n as HTMLButtonElement).disabled &&
        n.getAttribute('aria-disabled') !== 'true');
      // V3.2492: off-screen typed card got no ring
      // and no scroll — bring it into view once.
      if (!ringTarget && typedUsable &&
          scrolledBeatRef.current !== scrollKey) {
        scrolledBeatRef.current = scrollKey;
        typedEls.find((n) => n.getBoundingClientRect().width > 0 &&
          !(n as HTMLButtonElement).disabled &&
          n.getAttribute('aria-disabled') !== 'true')
          ?.scrollIntoView({ block: 'center' });
      }
      if (ringTarget && ringTarget.clip &&
          scrolledBeatRef.current !== scrollKey) {
        scrolledBeatRef.current = scrollKey;
        ringTarget.el.scrollIntoView({ block: 'center' });
      }
      // V3.2493: place ring has ONE writer — the
      // per-frame tracker. Locate writing it too
      // raced a stale mark over the live projection.
      const ringRect = beat?.target.kind === 'place' ? null
        : ringTarget ? clampGlowRing({
        x: ringTarget.rect.left - 6,
        y: ringTarget.rect.top - 6,
        w: ringTarget.rect.width + 12,
        h: ringTarget.rect.height + 12 }, window.innerWidth,
        window.innerHeight, ringTarget.clip) : null;
      if (beat?.target.kind !== 'place') setRing(ringRect);
      ringTargetRef.current = ringTarget?.el ?? null;
      setOffHint(fallback
        ? { dir: 'hidden',
            textAr: headerFallback
              ? 'الشريط مطوي، اضغط إظهار الشريط الأول.'
              : 'الباب داخل القائمة، افتحها الأول.' }
        : ringRect ? null
        : typedUsable
          ? { dir: 'hidden',
              textAr: 'اضغط «وديني هناك» أوصلك.' }
          : tutorialOffscreenHint(candidates, beatTargetAr));
      // V3.2063: dodge every open menu/bar/panel and the target.
      // V3.2068 owner defect: the registry missed the top HUD,
      // floating advisor and chips, and the size filter dropped
      // every full-width menu (build-sheet/bottom-homes are
      // inset-x-0) — the card sat ON them. Full-width counts;
      // only a true full-screen layer is unavoidable.
      // V3.2071 owner defect: hand-tagged panels were counted
      // but the bourse/settings/level modals carry no *-panel
      // tag, so the card sat ON the very menu the step sent
      // the player to use. Every open .game-panel now counts;
      // a panel nested inside another counted panel is dropped
      // so one menu is never scored twice.
      // V3.2299: the whole header bar counts too — fragments
      // alone left the stock/fold/badge lane free and the
      // card covered 78.4% of the header live. Dedupe is
      // geometric (tutorialObstacleRects), so the fixed pill/
      // advisor/side menu inside <header> still count.
      // V3.2300: the bourse ticker counts too, and the whole
      // header+ticker bottom is a hard safeTop — a panel
      // below must not trade the card back over the stack.
      const obstacleEls = [...document.querySelectorAll(
        '[data-ui="top-header"],[data-ui="bourse-ticker"],' +
        '[data-ui="bottom-homes"],' +
        '[data-ui="build-sheet"],' +
        '[data-ui="build-panel"],[data-ui$="-panel"],[role="dialog"],' +
        '.game-panel,' +
        '[data-ui="side-menu"],[data-ui="camera-controls"],' +
        '[data-ui="goals-panel"],#palace-panel,[data-search-panel],' +
        '[data-ui="hud-vitals"],[data-ui="advisor-touch"],' +
        '[data-ui="menu-pill"],[aria-label="إظهار الشريط"],' +
        // V3.2400: provinces chip sat untagged beside the
        // tagged goals chip — crowded landscape rested the
        // card over «الولايات» stealing its taps. Tag only,
        // never gate: its lesson practices through it.
        '[data-ui="goals-chip"],[data-ui="provinces-chip"],' +
        '[data-ui="mood-chip"],' +
        '[data-ui="advice-pill"],' +
        '[data-ui="need-tiles"],[data-ui="header-settings"],' +
        // V3.2377: the land+build offer and multi-buy
        // action strips are untagged z-30 bars — the card
        // rested on their confirm/cancel buttons. A free
        // band exists in both orientations, so register
        // them as obstacles instead of gating guidance.
        '[data-ui="land-offer"],[data-ui="bulk-buy"],' +
        // V3.2379: visit bar (z-30, «عودة لمملكتي») and
        // advice notice (z-[95] like the card, «فهمت»)
        // were untagged — the card rested on both buttons.
        // Portrait has a zero-overlap band for both, so
        // register them instead of gating: gating the
        // visit would hide the camera beat during its
        // own practice. Landscape visit keeps a recorded
        // least-overlap residual (no free band exists).
        '[data-ui="visit-bar"],[data-ui="advice-notice"],' +
        // V3.2381: toast stack (z-[95] like the card,
        // rendered before it — verdicts never expire),
        // both build banners (shown during placement
        // practice itself) and the fullscreen retry chip
        // were untagged; the card rested on their
        // dismiss/cancel buttons. Tag, never gate: a
        // toast gate hides guidance indefinitely behind
        // a verdict. 3 toasts landscape keeps a recorded
        // least-overlap residual (no zero spot exists).
        '[data-ui="toasts"],[data-ui="build-cancel-banner"],' +
        '[data-ui="active-build-banner"],' +
        '[data-ui="fullscreen-chip"],' +
        '[data-ui="build-stamp"],' +
        '[aria-label^="ارجع إلى"]')]
        .filter((n) => !n.closest('[data-tutorial-overlay]'));
      const obstacles = tutorialObstacleRects(obstacleEls
        .map((n) => { const r = (n as HTMLElement).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; }),
        window.innerWidth, window.innerHeight);
      const rectOf = (ui: string) => {
        const el = obstacleEls.find(
          (n) => (n as HTMLElement).dataset.ui === ui);
        if (!el) return null;
        const r = (el as HTMLElement).getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      };
      // V3.2506 Instinct live V3.2503: step-3 card
      // covered «الولايات» 63% — the chip was only a
      // weighted obstacle and the hard safeTop floor
      // stopped above it, so a crowded top spot / the
      // glide to the low spot crossed it. The chips
      // row bottom is part of the hard floor now.
      // V3.2509: floor from EVERY visible chip twin —
      // rectOf's first match could be a hidden/zero
      // twin and zero the floor live.
      const chipBottomOf = (ui: string) => Math.max(0,
        ...obstacleEls
          .filter((n) => (n as HTMLElement).dataset.ui === ui)
          .map((n) => {
            const r = (n as HTMLElement).getBoundingClientRect();
            return r.width > 0 && r.height > 0 &&
                r.bottom > 0 && r.top < window.innerHeight
              ? r.top + r.height : 0;
          }));
      const chipBottom = Math.max(
        chipBottomOf('goals-chip'),
        chipBottomOf('provinces-chip'));
      const safeTop = Math.max(tutorialSafeTop(
        rectOf('top-header'), rectOf('bourse-ticker'),
        rectOf('advice-pill')),
        chipBottom ? chipBottom + 8 : 0);
      const cardEl = cardRef.current;
      // V3.2750: while suspended the card is unmounted —
      // keep its last real size, never the 170 fallback,
      // or suspension would trap itself shut.
      if (cardEl?.offsetWidth && cardEl?.offsetHeight)
        lastCardSizeRef.current = {
          w: cardEl.offsetWidth, h: cardEl.offsetHeight };
      const card = lastCardSizeRef.current ?? {
        w: Math.min(360, window.innerWidth - 16), h: 104 };
      // V3.2503: place beat card dodges through the
      // same engine, fed the live mark as target —
      // pinned top covered advisor pill portrait and
      // the mark itself landscape (team audit).
      const markPt = beat?.target.kind === 'place'
        ? getMarkRectRef.current?.() : null;
      const markTarget = markPt &&
          markPt.x >= 0 && markPt.y >= 0 &&
          markPt.x <= window.innerWidth &&
          markPt.y <= window.innerHeight
        ? { x: markPt.x - 36, y: markPt.y - 36, w: 72, h: 72 }
        : null;
      // V3.2565: build stamps are protected first —
      // area scoring covered 40.3% of the in-game
      // stamp live when settings opened.
      // V3.2567/V3.2569: stamp behind a modal backdrop
      // is unreadable; protecting it covered settings
      // text. DOM truth: keep a stamp only inside an
      // open dialog, or when no aria-modal dialog is
      // open (non-modal sheet keeps stamp protection).
      // V3.2576: that filter was never wired here, so
      // the occluded in-game stamp stayed protected
      // and pushed the card into the top band, covering
      // the top bar live (inventory/fold 95.8%, settings
      // 82.8% at 390x844) while dialog-only obstacles
      // and safeTop 8 left the bar unprotected. Wire
      // the filter and keep the top bar an independent
      // obstacle with its own hard floor under a modal;
      // the band below the dialog then holds the card
      // with panel text, settings stamp and top bar
      // all at zero together.
      const dialogEls = obstacleEls.filter((n) =>
        n.getAttribute('role') === 'dialog' &&
        n.getAttribute('aria-modal') === 'true');
      const modalOpen = dialogEls.length > 0;
      const dialogRects = dialogEls
        .map((n) => { const r = (n as HTMLElement).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; })
        .filter((r) => r.w > 0 && r.h > 0);
      const stampRects = obstacleEls
        .filter((n) => (n as HTMLElement).dataset.ui === 'build-stamp')
        .map((n) => { const r = (n as HTMLElement).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; })
        .filter((r) => r.w > 0 && r.h > 0);
      const protectedRects = filterOccludedProtectedRects(
        stampRects, dialogRects);
      // V3.2579: the occluded in-game stamp is no longer
      // protected-first, but it is still a real rect the
      // card must not sit on — ordinary obstacle tier.
      // Bottom homes likewise: modal placement dropped
      // them, so the card intersected nav by 49px live.
      const occludedStampRects = stampRects.filter(
        (r) => !protectedRects.includes(r));
      const bottomHomeRects = obstacleEls
        .filter((n) =>
          (n as HTMLElement).dataset.ui === 'bottom-homes')
        .map((n) => { const r = (n as HTMLElement).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; })
        .filter((r) => r.w > 0 && r.h > 0);
      const topBarRects = obstacleEls
        .filter((n) => {
          const ui = (n as HTMLElement).dataset.ui;
          return ui === 'top-header' || ui === 'bourse-ticker' ||
            ui === 'header-settings' ||
            n.getAttribute('aria-label') === 'إظهار الشريط';
        })
        .map((n) => { const r = (n as HTMLElement).getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height }; })
        .filter((r) => r.w > 0 && r.h > 0);
      // V3.2750 slice 9: Inspector sheet text takes the
      // dialog tier — the protected stamp must never
      // trade the card back over real panel text.
      const palacePanelRects = obstacleEls
        .filter((n) => (n as HTMLElement).id === 'palace-panel')
        .map((n) => { const r = (n as HTMLElement)
            .getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width,
            h: r.height }; })
        .filter((r) => r.w > 0 && r.h > 0);
      const modalSafeTop = tutorialSafeTop(
        rectOf('top-header'), rectOf('bourse-ticker'));
      const effectiveSafeTop = modalOpen ? modalSafeTop : safeTop;
      const spot = tutorialCardPlacement({ vw: window.innerWidth,
        vh: window.innerHeight, card,
        obstacles: modalOpen
          ? tutorialObstacleRects(
              [...dialogRects, ...topBarRects,
                ...bottomHomeRects, ...occludedStampRects],
              window.innerWidth, window.innerHeight)
          : obstacles,
        target: markTarget ?? ringRect,
        safeTop: effectiveSafeTop,
        protectedRects,
        dialogRects: modalOpen ? dialogRects
          : palacePanelRects });
      // V3.2750: zero overlap impossible -> suspend the
      // card until the sheet closes, never cover text.
      const suspendedNow = !modalOpen &&
        tutorialCardPanelSuspended(spot, palacePanelRects);
      setCardSuspended((prev) => prev === suspendedNow
        ? prev : suspendedNow);
      // V3.2509: hysteresis never keeps a spot above
      // the chips floor — a stale prev within 4px of
      // the new spot could sit over the chips. V3.2750:
      // nor a prev resting on the Inspector sheet when
      // the new spot is clear of it.
      setPlace((prev) => prev && prev.y >= effectiveSafeTop &&
        Math.abs(prev.x - spot.x) < 4 &&
        Math.abs(prev.y - spot.y) < 4 &&
        (suspendedNow || !tutorialCardPanelSuspended(
          { ...spot, x: prev.x, y: prev.y },
          palacePanelRects))
        ? prev : { x: spot.x, y: spot.y });
    };
    locate();
    timer.current = window.setInterval(locate, 400);
    // V3.2474 owner defect: ring lagged scroll/rotate
    // up to 400ms then jumped — re-locate on scroll
    // (capture: sheet scroll does not bubble) and
    // resize, rAF-throttled; 400ms stays safety net.
    let raf = 0;
    const reloc = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => { raf = 0; locate(); });
    };
    window.addEventListener('scroll', reloc, true);
    window.addEventListener('resize', reloc);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', reloc, true);
      window.removeEventListener('resize', reloc);
    };
  }, [active, step, beatTargetAr, beatTargetKey]);

  // V3.2486: pulse fixed to its ONE target — every
  // frame re-measure only the cached element (or the
  // world mark projection), so the ring rides the
  // element/place while the map moves under it,
  // never lagging 400ms or glowing everything. One
  // rect read per frame; the scan stays at 400ms.
  useEffect(() => {
    if (!active || !step) return;
    let raf = 0;
    const near = (a: typeof ring, b: NonNullable<typeof ring>) =>
      !!a && Math.abs(a.x - b.x) < 0.5 &&
      Math.abs(a.y - b.y) < 0.5 &&
      Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;
    const track = () => {
      raf = window.requestAnimationFrame(track);
      if (beat?.target.kind === 'place') {
        const pt = getMarkRectRef.current?.();
        // V3.2493: absent/off-screen mark clears the
        // ring — never a fixed pulse far from truth.
        if (!pt || pt.x < 0 || pt.y < 0 ||
            pt.x > window.innerWidth ||
            pt.y > window.innerHeight) {
          setRing((prev) => prev === null ? prev : null);
          return;
        }
        const next = { x: pt.x - 36, y: pt.y - 36, w: 72, h: 72 };
        setRing((prev) => near(prev, next) ? prev : next);
        return;
      }
      const el = ringTargetRef.current;
      // V3.2497 ChatGPT: re-check shown every frame —
      // an element hidden after selection kept pulsing.
      // V3.2502: disabled rechecked too — a target
      // locked after selection clears its ring now,
      // not at the next 400ms locate.
      if (!el || !el.isConnected || !isShownEl(el) ||
          (el as HTMLButtonElement).disabled ||
          el.getAttribute('aria-disabled') === 'true') {
        setRing((prev) => prev === null ? prev : null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        setRing((prev) => prev === null ? prev : null);
        return;
      }
      const next = clampGlowRing({
        x: r.left - 6, y: r.top - 6,
        w: r.width + 12, h: r.height + 12 },
        window.innerWidth, window.innerHeight, null);
      if (next) setRing((prev) => near(prev, next) ? prev : next);
    };
    raf = window.requestAnimationFrame(track);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, step?.id, beat?.id, beatTargetKey]);

  // V3.1443: every remaining main lesson already taught early
  // means the program is done — save the end and close instead
  // of a blank card blocking just-in-time lessons.
  useEffect(() => {
    if (!active || jitStepId || index < TUTORIAL_MAIN_STEPS.length) return;
    const p = loadTutorialProgress(identity);
    saveTutorialProgress(identity, { index: TUTORIAL_MAIN_STEPS.length,
      skipped: p?.skipped ?? false, autoOff: p?.autoOff,
      seen: p?.seen ?? [] });
    close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, jitStepId, index]);

  // V3.1416 real practice: building it while the step is open
  // finishes the step at once (immediate feedback + grant).
  const hasPractice = !!(step?.practiceTheme ||
    step?.practiceThemes?.length || step?.practiceFlag);
  const builtNow = hasPractice && !!step &&
    practiceDone(step, buildingThemes, practiceFlags, replay);
  useEffect(() => {
    if (!hasPractice) return;
    // V3.2339: capture at presentation/arming, even while
    // market/bourse/embassy/advisor gates hide the card.
    // Completion behind the gate then celebrates on return;
    // practice done before arming remains press-claimed.
    baselineDone.current = tutorialPresentedBaseline(
      baselineDone.current, presented, builtNow);
    // V3.2063 dynamics: doing it live finishes the step with a
    // celebration, even before pressing فهمت — no lecture wait.
    if (!tutorialLiveCelebrationDue(
      baselineDone.current, active, builtNow, celebrating)) return;
    baselineDone.current = true;
    setReaction('done'); setCelebrating(true);
    softChime(muted); onClaim(step.id);
    // V3.2063: one visible celebration beat before moving on.
    // V3.2126: the timer lives in celebrateTimer like the فهمت
    // press path — a local timer with effect cleanup died when
    // the claim re-rendered App with a fresh practiceFlags
    // array inside the beat, hanging the card celebrating
    // forever. Step-switch/unmount cleanups clear the ref.
    celebrateTimer.current = window.setTimeout(() => {
      setCelebrating(false);
      if (replay) { close(); return; }
      if (jitStepId) { markSeen(step.id); close(); return; }
      const adv = tutorialAdvance(index);
      const seenNow = loadTutorialProgress(identity)?.seen ?? [];
      const landed = tutorialResumeIndex(adv.next, seenNow, claimedIds);
      const pauseNow = adv.pause || (landed < TUTORIAL_MAIN_STEPS.length &&
        TUTORIAL_MAIN_STEPS[landed].chapter !== step.chapter);
      saveTutorialProgress(identity, { index: landed, skipped: false, autoOff: false,
        seen: seenNow });
      setWaiting(false);
      if (pauseNow || landed >= TUTORIAL_MAIN_STEPS.length) close();
      else setIndex(landed);
    }, TUTORIAL_CELEBRATION_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presented, active, builtNow, waiting, practiceFlags, celebrating]);

  if (!active || !step) return null;

  const markSeen = (id: string) => {
    const p = loadTutorialProgress(identity);
    saveTutorialProgress(identity, { index: p?.index ?? index, skipped: p?.skipped ?? false,
      autoOff: p?.autoOff,
      seen: [...new Set([...(p?.seen ?? []), id])] });
  };
  const go = (next: number, skipped = false, pause = false,
    autoOff = false) => {
    setWaiting(false);
    const seenNow = loadTutorialProgress(identity)?.seen ?? [];
    // V3.1443: never land on a lesson already taught early;
    // skipping past a chapter end still pauses (V3.1431).
    const landed = tutorialResumeIndex(next, seenNow, claimedIds);
    const pauseNow = pause || (landed < TUTORIAL_MAIN_STEPS.length &&
      TUTORIAL_MAIN_STEPS[landed].chapter !== step.chapter);
    saveTutorialProgress(identity, { index: landed, skipped, autoOff, seen: seenNow });
    if (pauseNow || landed >= TUTORIAL_MAIN_STEPS.length) { close(); return; }
    setIndex(landed);
  };
  const understood = () => {
    // Practice steps finish by really building, not press alone:
    // already standing counts; otherwise wait here for the build.
    const outcome = tutorialPressOutcome(
      practiceDone(step, buildingThemes, practiceFlags, replay), celebrating, waiting);
    if (outcome === 'ignore') return;
    if (outcome === 'advance') {
      if (replay || jitStepId) { if (jitStepId) markSeen(step.id); close(); return; }
      const adv = tutorialAdvance(index); go(adv.next, false, adv.pause); return;
    }
    if (outcome === 'premature') {
      setWaiting(true); setReaction('premature'); setShaking(true);
      window.setTimeout(() => setShaking(false), 450); return;
    }
    // V3.2069 «مفيش تاثير»: a فهمت finish (non-practice welcome,
    // already-standing practice) celebrates visibly for one beat
    // — advisor reaction, gold sparkles, chime — before moving
    // on, exactly like a live practice finish. Gift claimed once
    // by this press; buttons lock so nothing double-fires.
    // V3.2339: lock baseline before claiming, so a due
    // live-celebration effect after card return cannot
    // claim/advance a second time behind this press.
    baselineDone.current = true;
    setReaction('done'); setCelebrating(true);
    softChime(muted); onClaim(step.id);
    celebrateTimer.current = window.setTimeout(() => {
      setCelebrating(false);
      if (replay) { close(); return; }
      if (jitStepId) { markSeen(step.id); close(); return; }
      const adv = tutorialAdvance(index);
      go(adv.next, false, adv.pause);
    }, TUTORIAL_CELEBRATION_MS);
  };
  const skipChapter = () => {
    if (celebrating) return;
    if (replay) { close(); return; }
    if (jitStepId) { markSeen(step.id); close(); return; }
    const skip = tutorialSkipChapter(index);
    // V3.1441: a chapter skip never silences place lessons.
    go(skip.next, true, skip.pause, false);
  };
  const restart = () => {
    if (celebrating) return;
    // V3.2293: opening ⋯ grows the card a second row and
    // «إعادة المرحلة» lands where «فهمت» just was — a fast
    // thumb must not lose the chapter in one press, so
    // restart asks «متأكد؟» exactly like skip-all.
    if (!confirmRestart) { setConfirmRestart(true); return; }
    // Restart replays the current chapter only; full restart
    // lives in Settings. Rewards never re-grant either way.
    const chapterStart = Math.max(0, TUTORIAL_MAIN_STEPS
      .findIndex((s) => s.chapter === step.chapter));
    saveTutorialProgress(identity, { index: chapterStart, skipped: false, autoOff: false,
      // V3.1443: replay must not be skipped as already taught.
      seen: (loadTutorialProgress(identity)?.seen ?? []).filter((id) =>
        !TUTORIAL_MAIN_STEPS.some(
          (s) => s.chapter === step.chapter && s.id === id)) });
    setWaiting(false); setConfirmSkipAll(false);
    setConfirmRestart(false);
    // V3.2286: restart can land on the same step id, so
    // the step-switch reset never fires — fold here.
    // V3.2339: same-step restart also recaptures baseline;
    // completed practice in the replay needs فهمت.
    baselineDone.current = null;
    setShowMore(false);
    setIndex(chapterStart);
  };
  const skipAll = () => {
    if (celebrating) return;
    if (!confirmSkipAll) { setConfirmSkipAll(true); return; }
    go(TUTORIAL_MAIN_STEPS.length, true, false, true);
  };

  return (
    <div dir="rtl" data-tutorial-overlay className="pointer-events-none fixed inset-0 z-[95]">
      <style>{`
        @keyframes tutorial-pulse {
          0%,100% { opacity: .95; transform: scale(1); }
          50% { opacity: .35; transform: scale(1.04); }
        }
        .tutorial-pulse { animation: tutorial-pulse 1.1s ease-in-out infinite; }
        .tutorial-pulse-strong { animation: tutorial-pulse .55s ease-in-out infinite;
          box-shadow: 0 0 40px 12px rgba(242,202,107,.95) !important; }
        @keyframes tutorial-bob {
          0%,100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .tutorial-bob { animation: tutorial-bob 2.2s ease-in-out infinite; }
        @keyframes tutorial-shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }
        .tutorial-shake { animation: tutorial-shake .4s ease-in-out; }
        @keyframes tutorial-celebrate { 0%{transform:scale(1)} 40%{transform:scale(1.02)} 100%{transform:scale(1)} }
        .tutorial-celebrate { animation: tutorial-celebrate .7s ease-in-out;
          box-shadow: 0 0 34px 8px rgba(242,202,107,.85); }
        @keyframes tutorial-sparkle-pop { 0%{opacity:0; transform:translateY(6px) scale(.6)} 35%{opacity:1} 100%{opacity:0; transform:translateY(-14px) scale(1.25)} }
        .tutorial-sparkles { pointer-events: none;
          animation: tutorial-sparkle-pop .95s ease-out forwards; }
        @keyframes tutorial-in { from{opacity:0; transform:translateY(10px)} to{opacity:1; transform:none} }
        .tutorial-in { animation: tutorial-in .35s ease-out; }
        @keyframes tutorial-beat-pop { 0%{transform:scale(1)} 40%{transform:scale(1.06)} 100%{transform:scale(1)} }
        .tutorial-beat-pop { animation: tutorial-beat-pop .45s ease-out;
          transform-origin: right center; }
        @keyframes tutorial-arrow-bounce { 0%,100%{transform:translate(-50%,0)} 50%{transform:translate(-50%,-6px)} }
        .tutorial-arrow { animation: tutorial-arrow-bounce .8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .tutorial-pulse, .tutorial-pulse-strong,
          .tutorial-bob, .tutorial-arrow,
          .tutorial-shake, .tutorial-celebrate, .tutorial-in,
          .tutorial-sparkles, .tutorial-beat-pop { animation: none; }
          [data-tutorial-overlay] .tutorial-in { transition: none; }
        }
      `}</style>
      {ring && beat?.target.kind !== 'place' && (
        // V3.2488: ring is light only — it sat over the
        // real door/card and ate the player's press.
        <div aria-hidden data-tutorial-guide-ring
          className={`${idleHint && idleHint.level >= 2 ? 'tutorial-pulse-strong' : 'tutorial-pulse'} pointer-events-none fixed rounded-2xl border-4 border-[#F2CA6B] bg-transparent shadow-[0_0_24px_6px_rgba(242,202,107,.75)]`}
          style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h }}>
          {(() => { const cx = tutorialArrowCenterX(ring, window.innerHeight);
            if (cx === null) return null;
            const st = { left: cx - ring.x };
            return tutorialArrowSide(ring, window.innerHeight) === 'below'
            ? <span aria-hidden style={st} className="tutorial-arrow absolute -bottom-7 -translate-x-1/2 text-2xl font-black text-[#C9962E]">▲</span>
            : <span aria-hidden style={st} className="tutorial-arrow absolute -top-7 -translate-x-1/2 text-2xl font-black text-[#C9962E]">▼</span>; })()}
        </div>
      )}
      {ring && beat?.target.kind === 'place' && (
        <div aria-hidden className={`${idleHint && idleHint.level >= 2 ? 'tutorial-pulse-strong' : 'tutorial-pulse'} fixed rounded-2xl border-4 border-[#F2CA6B] shadow-[0_0_24px_6px_rgba(242,202,107,.75)]`}
          style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h }}>
          {(() => { const cx = tutorialArrowCenterX(ring, window.innerHeight);
            if (cx === null) return null;
            const st = { left: cx - ring.x };
            return tutorialArrowSide(ring, window.innerHeight) === 'below'
            ? <span aria-hidden style={st} className="tutorial-arrow absolute -bottom-7 -translate-x-1/2 text-2xl font-black text-[#C9962E]">▲</span>
            : <span aria-hidden style={st} className="tutorial-arrow absolute -top-7 -translate-x-1/2 text-2xl font-black text-[#C9962E]">▼</span>; })()}
        </div>
      )}
      {!ring && offHint && offHint.dir !== 'hidden' && (
        <div aria-hidden data-dir={offHint.dir}
          className="tutorial-offscreen tutorial-arrow fixed z-[96] text-3xl font-black text-[#C9962E] drop-shadow"
          style={offHint.dir === 'below' ? { bottom: 6, left: '50%' }
            : offHint.dir === 'above' ? { top: 6, left: '50%' }
            : offHint.dir === 'right' ? { right: 6, top: '50%' }
            : { left: 6, top: '50%' }}>
          {offHint.dir === 'below' ? '▼' : offHint.dir === 'above' ? '▲'
            : offHint.dir === 'right' ? '▶' : '◀'}
        </div>
      )}
      {/* V3.2481 owner verdict: one short instruction,
          one glowing target, press it, auto-advance.
          Slim bar only; advisor stands 3D in world.
          V3.2503: every beat incl. place placed by the
          dodge engine — never pinned over pill/mark. */}
      {/* V3.2583: Instinct live V3.2581 measured the
          painted Cairo line box 2px taller per line
          than V3.2580 leading (title 27/25, sub 40/38,
          numbers 21/19 scroll-vs-client, both
          orientations). Leading matches the measured
          box; worst card 71->77px, landscape reserve
          widened 6px so zero cover stays intact. */}
      {!cardSuspended && (
      <div ref={cardRef}
        style={place ? { left: place.x, top: place.y,
              width: 'min(360px, calc(100vw - 16px))' } : undefined}
        className={`tutorial-in pointer-events-auto absolute flex items-center gap-2 ${showMore && !compact && !jitStepId && !replay ? 'flex-wrap rounded-3xl py-1.5' : 'rounded-full py-0.5'} border-2 border-[#C9962E] bg-[#FBF3DF]/97 pe-1.5 ps-4 shadow-2xl ${place ? '' : 'inset-x-2 bottom-20 mx-auto max-w-[360px]'} ${shaking ? 'tutorial-shake' : ''} ${celebrating ? 'tutorial-celebrate' : ''}`}>
        {celebrating && (
          <span aria-hidden className="tutorial-sparkles pointer-events-none shrink-0 text-lg text-[#C9962E]">✦✦✦</span>
        )}
        <div aria-live="polite" className="min-w-0 flex-1">
          <p className="text-base font-black leading-[27px] text-[#14524A]">
            {celebrating ? 'أحسنت يا ملك!'
              : beat ? beat.labelAr : 'خلصت الخطوة دي'}
          </p>
          {!celebrating && reaction === 'waiting' && beatReaction ? (
            <p key={beatDoneCount} className="tutorial-beat-pop text-xs font-bold leading-[21px] text-[#14524A]">
              {beatReaction}
            </p>
          ) : !celebrating && offHint ? (
            <p className="tutorial-offscreen-text text-xs font-bold leading-[21px] text-[#6B5636]">
              {offHint.textAr}
            </p>
          ) : !celebrating && idleHint ? (
            <p className="tutorial-idle-hint text-xs font-bold leading-[21px] text-[#6B5636]">
              {idleHint.textAr}
            </p>
          ) : !celebrating && (
            <p className="text-xs font-bold leading-[21px] text-[#6B5636]">
              {step.textAr}
            </p>
          )}
        </div>
        {beats.length > 1 && (
          <span aria-label="تقدم الخطوة" className="tutorial-beats shrink-0 text-xs font-extrabold leading-[21px] text-[#14524A]">
            {beats.map((b) => b.done ? '✓' : b.id === beat?.id ? '●' : '○').join(' ')}
          </span>
        )}
        {!jitStepId && !replay && (
          <span className="shrink-0 text-xs font-extrabold leading-[21px] text-[#8A6D2F]">
            {index + 1}/{TUTORIAL_MAIN_STEPS.length}
          </span>
        )}
        {beat && beat.target.kind !== 'none' && (
          <button type="button" onClick={pressGuideTarget}
            disabled={celebrating}
            className="min-h-11 shrink-0 whitespace-nowrap rounded-full bg-[#14524A] px-3 text-sm font-black text-white shadow disabled:opacity-70">
            وديني هناك
          </button>
        )}
        {!beat && (
          <button type="button" onClick={understood} disabled={celebrating}
            className="min-h-11 shrink-0 rounded-full bg-[#14524A] px-4 text-sm font-black text-white shadow disabled:opacity-70">
            فهمت
          </button>
        )}
        <button type="button" onClick={skipChapter} disabled={celebrating}
          aria-label={replay ? 'إغلاق' : 'تخطي'}
          className="min-h-11 w-11 shrink-0 rounded-full border border-[#C9962E] bg-white/70 text-sm font-black text-[#2B2118] disabled:opacity-70">
          ✕
        </button>
        {!compact && !jitStepId && !replay && (
          <button type="button" onClick={() => setShowMore(!showMore)}
            disabled={celebrating}
            aria-label="خيارات التعليم" aria-expanded={showMore}
            className="min-h-11 w-11 shrink-0 rounded-full border border-[#C9962E] bg-white/70 text-sm font-black text-[#2B2118] disabled:opacity-70">
            ⋯
          </button>
        )}
        {showMore && !compact && !jitStepId && !replay && (
          <button type="button" onClick={restart} disabled={celebrating}
            className="min-h-11 shrink-0 whitespace-nowrap rounded-full border border-[#C9962E] bg-white/70 px-3 text-sm font-black text-[#2B2118] disabled:opacity-70">
            {confirmRestart ? 'متأكد؟ إعادة' : 'إعادة المرحلة'}
          </button>
        )}
        {showMore && !compact && !jitStepId && !replay && (
          <button type="button" onClick={skipAll} disabled={celebrating}
            className="min-h-11 shrink-0 whitespace-nowrap rounded-full border border-[#C9962E] bg-white/70 px-3 text-sm font-black text-[#2B2118] disabled:opacity-70">
            {confirmSkipAll ? 'متأكد؟ تخطي الكل' : 'تخطي الكل'}
          </button>
        )}
      </div>
      )}
    </div>
  );
}


/** V3.1418 permanent kingdom guide: every explanation stays
 *  retrievable; pressing one replays it with the advisor. */
export function TutorialGuide({ active, claimedIds = [], onClose, onPick }: {
  active: boolean;
  claimedIds?: string[];
  onClose: () => void;
  onPick: (stepId: string) => void;
}) {
  if (!active) return null;
  const chapters: [number, string][] = [
    [1, 'البداية'], [2, 'النمو'], [3, 'العالم']];
  return (
    <div dir="rtl" className="fixed inset-0 z-[96] flex items-end justify-center bg-black/40 p-2 max-sm:pb-[64px] sm:items-center">
      <div role="dialog" aria-modal="true" aria-label="دليل المملكة"
        data-ui="tutorial-guide-panel"
        className="max-h-[78dvh] max-lg:landscape:max-h-[calc(100dvh-152px)] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-[#C9962E] bg-[#FBF3DF] p-3 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <p className="text-base font-black text-[#14524A]">دليل المملكة</p>
          <button type="button" onClick={onClose}
            className="min-h-11 rounded-xl border border-[#C9962E] bg-white/70 px-3 text-sm font-extrabold text-[#2B2118]">
            إغلاق
          </button>
        </div>
        <p className="mt-1 text-sm font-bold text-[#2B2118]">
          اضغط أي شرح يرجع يظهر لك.
        </p>
        {chapters.map(([chapter, name]) => (
          <div key={chapter} className="mt-3">
            <p className="text-sm font-black text-[#8A6D2F]">{name}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {guideSteps().filter((s) => s.chapter === chapter).map((s) => (
                <button key={s.id} type="button" onClick={() => onPick(s.id)}
                  className="min-h-11 rounded-xl border border-[#C9962E] bg-white/80 px-3 text-sm font-extrabold text-[#2B2118]">
                  {claimedIds.includes(s.id) ? '✓ ' : ''}{s.titleAr}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
