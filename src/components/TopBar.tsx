import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  Bell,
  ChevronDown,
  Compass,
  Frown,
  Gem,
  Globe,
  Handshake,
  Lock,
  Medal,
  Menu,
  Meh,
  Pause,
  Settings,
  ShoppingBag,
  Smile,
  Sparkles,
  Star,
  Store,
  Sun,
  Users,
  Warehouse,
} from 'lucide-react';
import { countUnreadDailyBriefings, countUnreadFaxes } from '../game/advisor';
import { alertsCountAr, noticesCountAr, pointsCountAr, starsOrFractionCountAr } from '../game/countNounAr';
import { fpsBandLabel, useFpsSampler, type FpsDisplay } from './perf';
import {
  CLOCK_CONSTANTS,
  formatClock,
  isNightMinute,
  minuteOfDayOf,
} from '../game/clock';
import {
  FREE_MAX_TIME_SPEED,
  PRO_TIME_SPEED_RUNGS,
  TIME_SPEED_NAME_AR,
  TIME_SPEED_OPTIONS,
  TIME_SPEED_TRUTH_AR,
  isProTier,
  isTimeSpeedRungLocked,
  proTimeSpeedNameAr,
  type TimeSpeed,
} from '../game/timeSpeed';
import {
  DEVELOPER_MODE_LABELS_AR,
  isDeveloperAccount,
  type DeveloperModePreference,
} from '../game/developerMode';
import { getNextPrayer } from '../game/prayer';
import { formatLastSaveAr, readLastSavedAtMarker } from '../game/saveIndicator';
import {
  QUALITY_MODE_NAMES_AR,
  QUALITY_TIER_NAMES_AR,
  type QualityMode,
  type QualityTier,
} from '../game/qualityGovernor';
import { STRINGS } from '../game/strings';
import type { GameState } from '../game/types';
import type { CloudSyncStatus, OnlineWorldUser } from '../net/worldTypes';
import { clampHeaderOffset, compactHeaderNumber, HEADER_OFFSET_KEY } from './headerLayout';
import {
  topBarEscapeLayer, type TopBarEscapeLayer,
} from './topBarEscape';
import { FpsChip } from './perf';
import { ResourceIcon } from './ResourceIcon';
import { kingdomStars } from '../game/hudDetails';
import { playerLevelFromState, xpForLevel } from '../game/personalGoals';
import type { HudDetailKind } from './HudDetailsPanel';

interface TopBarProps {
  state: GameState;
  timeSpeed: TimeSpeed;
  onTimeSpeedChange: (speed: TimeSpeed) => void;
  cloudSyncStatus: CloudSyncStatus;
  localSaveFailed?: boolean;
  isOnlineWorld?: boolean;
  pendingEmbassyProposals?: number;
  onOpenSharedWorld: () => void;
  onOpenStock: () => void;
  onOpenMarket?: () => void;
  onOpenEmbassies?: () => void;
  onOpenWorldMap?: () => void;
  /** V3.1055: «صندوق الماس» menu row (phone side menu + desktop
      cluster alike) — the store had no menu entry at all. */
  onOpenDesignsStore?: () => void;
  onOpenAdvisor: () => void;
  /** V3.1266: advisor first step merged into the advisor button
      itself (no new block); null while the advice pill or a long
      panel is open. Tap still opens the panel. */
  advisorStepAr?: string | null;
  onOpenBourse: () => void;
  onOpenSettings: () => void;
  /** V3.198 (احمد): tapping a HUD vital opens its real details. */
  onOpenHudDetail?: (kind: HudDetailKind) => void;
  /** V3.1435: level badge press opens level details home. */
  onOpenLevel?: () => void;
  /** Combined unread count (dev-news unread + actionable items) from the
      last fetch / live local state — never triggers a fetch itself. */
  notificationsUnread?: number;
  onOpenNotifications?: () => void;
  /** Header FPS chip (owner addition, 2026-12-06 11:37): the live FPS
      from App's shared sampler + the quality override — the SAME mode
      state and change handler the Settings «الأداء» control uses. */
  fps?: FpsDisplay;
  qualityMode?: QualityMode;
  qualityTier?: QualityTier;
  onQualityModeChange?: (mode: QualityMode) => void;
  /** Signed-in account (null = guest). Developer mode — every unlock
      gate open + PRO tier — is decided from this identity alone. */
  accountUser?: OnlineWorldUser | null;
  /** Two-mode toggle (2026-12-06 14:51): the developer account's persisted mode. Shown ONLY to that account. */
  developerModePref?: DeveloperModePreference;
  onDeveloperModeChange?: (mode: DeveloperModePreference) => void;
  onOpenAdminConsole?: () => void;
  /** PRO from the account's subscription doc / promo PRO (App computes it with the real clock). */
  accountProActive?: boolean;
  /** V3.440: App owns the single Escape listener/order (V3.371 law);
      TopBar only reports which local layer is open (V3.1065: the
      z-40 menus vs the z-70 PRO modal sit at different heights in
      the one order) and closes its topmost layer when App bumps
      the signal. */
  onMenuLayerChange?: (layer: TopBarEscapeLayer | null) => void;
  menuCloseSignal?: number;
  /** V3.2472: a build category panel is open — the
      folded menu/advisor cluster shifts left of it
      in the 1024..3299 band instead of burying
      behind it (header z-40 context vs the panel
      wrapper z-[60] in App). */
  buildPanelOpen?: boolean;
}

/**
 * Play-screen header (owner law B10 + 2026-12-05 live-play orders).
 *
 * The header itself carries ONLY the essentials: the kingdom's four
 * vitals (gold, population, satisfaction, reputation — the same live
 * state fields as always), ONE stock button («المخزون») that opens the
 * warehouse panel with every resource, a PREPARED empty slot for the
 * future kingdom-rating system (no value exists yet, so the slot shows
 * an honest dash — never an invented number), and the settings gear.
 * All 25 warehouse resources LEFT the header: they live in the stock
 * panel now, one tap away.
 *
 * The secondary controls cluster (clock + time speed, shared world,
 * online-world entries, advisor, bourse) stays in the header on
 * sm-and-up. On phones it becomes a floating HUD pill over the scene's
 * top corner (same buttons, same handlers — a regrouping, not a
 * removal), so the header stays a single line that fits 390px with
 * every vital visible.
 *
 * Header-fit (owner live defect, 2026-12-06 15:21 + 15:24): the FPS
 * chip's ~65px pushed the always-shrink-0 row past phone widths
 * (measured 429px of content at genesis values — +39px over a 390px
 * screen, the chip alone is the regression vs the pre-chip 364px).
 * The row now fits 360–430px by construction: tighter phone spacing,
 * compact gold/population numbers on phones once they reach five
 * digits, the rating slot's medal stepping aside under 380px, the
 * developer badge reduced to its gold dot on phones, and both header
 * dropdowns anchored inside the viewport. Landscape phones (short,
 * wide, below lg) reuse the portrait arrangement — the cluster floats
 * as the same side column and the bottom bar groups centred — instead
 * of one stretched, scattered row. No law element is removed or
 * hidden at any width: the four vitals, the stock button and the FPS
 * chip all stay visible and tappable. Proven by
 * sandbox-tests/header-fit-test.ts (arithmetic geometry model fed by
 * measured Cairo text metrics).
 *
 * Header-mobile (defect 2 of 4, owner correction 2026-12-07): the
 * single row still crammed/clipped on his phone — 4.7px model slack
 * @360 at two-digit values, sat/rep 100 re-clipping the gear, 2px
 * gaps, 26-32px targets. Portrait phones now compose natively in
 * TWO rows (row 1: four vitals + badge dot + 40px gear; row 2:
 * stock + rating + FPS spread justify-between, 40px targets, 6px
 * gaps; safe-area env() padding present but inert without
 * viewport-fit=cover) instead of shrinking everything into one
 * line. Landscape phones keep one row (width ample, height scarce);
 * the secondary cluster floats as the side column for ALL
 * 640-1023px widths, so 768px tablet portrait fits too. Nothing is
 * removed or hidden at any width. Proven by
 * sandbox-tests/header-mobile-test.ts.
 *
 * Header-menu2 (owner device-proof FAILURE 2026-12-07 17:57, Brave
 * portrait pop 60: «الهيد ارتفاعه لسه كبير وقائمه جانبيه لسه كبيره
 * مش بتختفي حرفيا ux ui =0»): the 99px two-row header + 28px ticker
 * and the always-open side column failed acceptance. Portrait rows
 * are now 30px visual (44px hit height via pseudo-element inset
 * expansion on gear/stock/FPS), header 70px + ticker 20px = 90px
 * stack (was 127). The two mystery slots are gone from phones: the
 * developer badge (the yellow dot — dot-only below sm, redundant
 * with the labelled floating dev chip) renders only at sm+ where its
 * word shows, and the empty prepared rating slot (dashed medal,
 * label hidden below 2xl) renders only at xl+ labelled. The side
 * cluster below lg folds by default to a labelled pill and expands
 * to labelled 44px rows with an explicit «إخفاء القائمة» fold.
 * Landscape below lg: header 44px + ticker 22px = 66px (was 76).
 * Proven by sandbox-tests/header-menu2-test.ts.
 *
 * Header-menu2 fix round (senior review REQUEST CHANGES): the first
 * cut's symmetric pseudo-expansion made gear (row 1, physical left)
 * steal 11px of the FPS chip's hit band directly below it (FPS owned
 * 33px, not 44) and stock/FPS stole the ticker band; the folded pill
 * anchored top-52 at 640-1023, covering the ticker (stack 66/76).
 * Portrait is now partitioned honestly: row 1 is the non-interactive
 * vitals only (22px visual, y4-26), row 2 holds ALL portrait
 * interactive controls (stock + FPS at the RTL start, gear pushed to
 * the physical left) at 30px visual (y34-64) with ONE shared hit
 * band y26-70 (after:-top-[8px]/-bottom-[6px]) that touches neither
 * the vitals band above nor the ticker below (y70-90, fully owned
 * by the ticker), and the three hit rectangles are x-disjoint at
 * 360px extremes — each owns >=44px in both dimensions. Header
 * stays 70px, stack 90px. The pill anchors below the stack at every
 * width: 72 landscape <lg (66+6, incl. sub-640), 82 tablet portrait
 * (76+6), 158 phone portrait (chips row measured live y108-152, +6; V3.1204); the expanded
 * scroll cap is recalibrated per anchor (100dvh-190/-200/-256) so
 * the expanded menu always ends 12px above the 56px dock.
 *
 * Header-menus3 (owner device-proof FAILURE 2026-12-07 21:37-21:42,
 * Brave portrait pop 68 FPS 13-15: header still far too tall, opened
 * menu text clipped at the side): portrait is ONE row again, made
 * possible by lightening the one non-essential — the FPS chip left
 * the portrait row, merged into the folded side-menu pill (gauge +
 * live number) with its labelled quality choices inside the expanded
 * menu (same handler/mode); the chip itself remains at landscape /
 * tablet / desktop. Portrait header 44px (pt4 + 36px controls + pb3
 * + border) + ticker 18 = 62px stack (was 90); landscape 44 + 18 =
 * 62 (was 66). Stock (label kept) + gear own 44x44 hit rectangles
 * inside the header; vitals stay readable at value extremes @360.
 * Menus: quality menu measured from the chip's real rect and
 * clamped inside the viewport (fix round: right-0 still clipped
 * left at 480/640px extremes, where vitals+stock precede the chip),
 * speed list in-flow below lg with capped own scroll, clock tooltip
 * capped/wrapping, side
 * menu width capped. Pill anchors 68/110/82, caps 186/228/200,
 * overlay clear line 68. Browser UI/fullscreen NOT claimed closed.
 * Proven by tests/header-menus3-test.ts.
 */
export function TopBar({
  state,
  timeSpeed,
  onTimeSpeedChange,
  cloudSyncStatus,
  localSaveFailed = false,
  isOnlineWorld = false,
  pendingEmbassyProposals = 0,
  onOpenSharedWorld,
  onOpenStock,
  onOpenMarket,
  onOpenEmbassies,
  onOpenWorldMap,
  onOpenDesignsStore,
  onOpenAdvisor,
  advisorStepAr,
  onOpenBourse,
  onOpenSettings,
  onOpenHudDetail,
  onOpenLevel,
  notificationsUnread = 0,
  onOpenNotifications,
  fps: fpsProp,
  qualityMode,
  qualityTier,
  onQualityModeChange,
  accountUser = null,
  developerModePref = 'developer',
  onDeveloperModeChange,
  onOpenAdminConsole,
  accountProActive = false,
  onMenuLayerChange,
  menuCloseSignal = 0,
  buildPanelOpen = false,
}: TopBarProps) {
  const ownFps = useFpsSampler(fpsProp === undefined);
  const fps = fpsProp !== undefined ? fpsProp : ownFps;
  const [clockTipOpen, setClockTipOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [proStubOpen, setProStubOpen] = useState(false);
  const [proStubSpeed, setProStubSpeed] = useState<number | null>(null);
  // V3.450 Instinct V3.448: locked 5x read as disabled with no
  // subscription message. The rung is actionable (it opens the
  // PRO explanation), so it must never declare aria-disabled;
  // activate on pointer-down like crown/return, dedupe click.
  const proRungPointerAtRef = useRef(0);
  const handleProRungPress = (speed: number, locked: boolean) => {
    proRungPointerAtRef.current = Date.now();
    if (locked) {
      setProStubSpeed(speed);
      setSpeedMenuOpen(false);
      setProStubOpen(true);
    } else {
      onTimeSpeedChange(speed as TimeSpeed);
      setSpeedMenuOpen(false);
    }
  };
  const handleProRungClick = (speed: number, locked: boolean) => {
    if (Date.now() - proRungPointerAtRef.current < 700) return;
    handleProRungPress(speed, locked);
  };
  const [fpsMenuOpen, setFpsMenuOpen] = useState(false);
  const [devMenuOpen, setDevMenuOpen] = useState(false);
  const [headerFolded, setHeaderFolded] = useState(false);
  // V3.424 owner: header movable so he can watch the scene — drag the
  // handle vertically, offset persisted, double-click resets.
  const [headerOffsetY, setHeaderOffsetY] = useState<number>(() => {
    try { return clampHeaderOffset(Number(localStorage.getItem(HEADER_OFFSET_KEY) ?? 0), window.innerHeight); }
    catch { return 0; }
  });
  const headerDragRef = { current: null as { startY: number; startOffset: number } | null };
  const onHeaderDragStart = (e: ReactPointerEvent) => {
    headerDragRef.current = { startY: e.clientY, startOffset: headerOffsetY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onHeaderDragMove = (e: ReactPointerEvent) => {
    const drag = headerDragRef.current;
    if (!drag) return;
    setHeaderOffsetY(clampHeaderOffset(drag.startOffset + (e.clientY - drag.startY), window.innerHeight));
  };
  const onHeaderDragEnd = () => {
    if (!headerDragRef.current) return;
    headerDragRef.current = null;
    try { localStorage.setItem(HEADER_OFFSET_KEY, String(headerOffsetY)); } catch { /* best-effort */ }
  };
  // Header-menu2 (owner device-proof failure 2026-12-07 17:57): the
  // floating side menu below lg starts FOLDED to one labelled pill
  // («القائمة» + live clock + speed); tapping expands the labelled
  // column, tapping again («إخفاء القائمة») returns the scene. At lg+
  // the cluster is in the header row as always (toggle hidden).
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  // V3.2410: the menu stays mounted while folded (v32184), so a
  // scroll down to a late row survived closing and the next open
  // showed mid-content (Instinct live y -230 landscape). Every
  // open starts at the top, reset before paint so no flash.
  const sideMenuRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (sideMenuOpen && sideMenuRef.current)
      sideMenuRef.current.scrollTop = 0;
  }, [sideMenuOpen]);
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(() =>
    readLastSavedAtMarker()
  );
  useEffect(() => {
    const refresh = () => setLastSavedAt(readLastSavedAtMarker());
    refresh();
    const id = window.setInterval(refresh, 5000);
    return () => window.clearInterval(id);
  }, []);
  // V3.440 Instinct V3.439: crown/search still covered live —
  // the lg-band right-[64px] competed with max-2xl:right-[8px]
  // and cascade order differs between installers, so the offset
  // lost on Cloudflare. Bands are now disjoint (max-lg vs
  // lg..<2xl): no competing right utility in either band.
  // V3.440 Instinct: Escape did not close the pause/side menu (its
  // state is local here, invisible to App's Escape stack), and the
  // open side menu then blocked the search button. App keeps the
  // single Escape listener and order (V3.371 law): TopBar reports
  // "a local menu is open" and, on App's close signal, closes
  // exactly its topmost layer — one press, one layer.
  // V3.2344: at 2xl the side controls are always in the
  // header row; below it they exist only while the side
  // menu is open. Escape counts visible layers only.
  // V3.2464: 2xl itself moved 1536 -> 3300px (index.css
  // @theme) — the inline row is ~2630-3300px wide, so at
  // 1536..2560 it clipped the settings gear off-screen;
  // the folded pill carries everything below 3300.
  const [wideSide, setWideSide] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(min-width: 3300px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 3300px)');
    const onChange = (e: MediaQueryListEvent) =>
      setWideSide(e.matches);
    mq.addEventListener('change', onChange);
    setWideSide(mq.matches);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const topBarLayer = topBarEscapeLayer({
    proStubOpen, devMenuOpen, speedMenuOpen,
    fpsMenuOpen, clockTipOpen, sideMenuOpen,
    sideVisible: sideMenuOpen || wideSide,
    headerFolded,
  });
  useEffect(() => { onMenuLayerChange?.(topBarLayer); },
    [topBarLayer, onMenuLayerChange]);
  useEffect(() => {
    if (menuCloseSignal <= 0) return;
    const layer = topBarEscapeLayer({
      proStubOpen, devMenuOpen, speedMenuOpen,
      fpsMenuOpen, clockTipOpen, sideMenuOpen,
      sideVisible: sideMenuOpen || wideSide,
      headerFolded,
    });
    if (layer === 'pro') setProStubOpen(false);
    else if (layer === 'dev') setDevMenuOpen(false);
    else if (layer === 'speed') setSpeedMenuOpen(false);
    else if (layer === 'fps') setFpsMenuOpen(false);
    else if (layer === 'clock') setClockTipOpen(false);
    else if (layer === 'side') setSideMenuOpen(false);
    // Signal-only: layer states are read fresh at signal change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuCloseSignal]);
  const lastSaveLabel = formatLastSaveAr(
    lastSavedAt ?? state.lastSavedAt,
    cloudSyncStatus
  );
  // Developer mode (owner ruling 2026-12-05 22:01): the developer's
  // own signed-in account — and only that account — tests with every
  // gate open. The badge below is the visible marker, so he always
  // knows he is in developer mode.
  const isDevIdentity = isDeveloperAccount(accountUser);
  // Mode-aware (14:51): in «لاعب عادي» every gate here reads exactly as
  // for a normal player; the identity alone only drives the toggle's
  // own visibility.
  const isDeveloper = isDevIdentity && developerModePref === 'developer';
  const proTierUser = accountUser
    ? { ...accountUser, proActive: accountProActive }
    : accountUser;
  const unreadFaxes = countUnreadFaxes(state.officeFaxes);
  // Daily secretary: unread daily briefings join the same badge, so
  // the king sees the new report without hunting for it.
  const unreadDaily = countUnreadDailyBriefings(state.advisorDailyBriefings);
  // V3.57: pending investment/land requests join the advisor badge
  // live — a new request is visible the moment it is generated.
  const advisorBadge = unreadFaxes + unreadDaily + state.landRequests.length;
  // Honest sum shown on the folded side-menu pill so folding never
  // masks the fact that something awaits the king (each count keeps its own
  // badge inside the expanded menu too).
  // V3.1257: advisor count moved to its own touch segment beside
  // the pill, so the pill badge carries only the rest.
  const sideMenuBadge =
    notificationsUnread + pendingEmbassyProposals;
  const hasCriticalBrief = Boolean(
    state.advisorBriefing?.lines.some((l) => l.severity === 'critical') ||
      state.advisorDailyBriefings?.some((b) =>
        [...b.events, ...b.missing, ...b.guidance].some(
          (l) => l.severity === 'critical'
        )
      )
  );
  const minuteOfDay = minuteOfDayOf(state);
  const clockText = formatClock(minuteOfDay);
  const isNight = isNightMinute(minuteOfDay);
  const nextPrayer = getNextPrayer(state);
  const nextPrayerLineAr = `الصلاة القادمة تقريبيًا: ${nextPrayer.nameAr} ${formatClock(nextPrayer.minute)}`;
  const clockTooltipAr = `اليوم في المملكة = ساعة حقيقية واحدة — ${nextPrayerLineAr}`;
  const dayProgressPct = Math.min(
    100,
    Math.round(
      (state.clock.secondsOfDay / CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) * 100
    )
  );
  const roundedRep = Math.round(state.reputation);
  // V3.198 (احمد): stars = kingdom impact on the whole world, starts 0.
  const stars = kingdomStars(state).stars;
  const filledStars = Math.floor(stars);
  // Ahmed 2026-12-14: Level fixed in the header/HUD at every width —
  // the player's XP level (the same level that unlocks lore parts),
  // always visible, never folded into a menu.
  const playerLevel = playerLevelFromState(state);
  const kingdomLevel = Math.max(1, Math.floor(state.level) || 1);
  const xpLevel = Math.max(1, Math.floor(state.personalGoal?.level ?? 1) || 1);
  const playerXp = Math.max(0, Math.floor(state.personalGoal?.xp ?? 0));
  const xpNeeded = xpForLevel(playerLevel);
  const xpPct = Math.min(100, Math.round((playerXp / xpNeeded) * 100));

  const SatisfactionIcon =
    state.satisfaction >= 60 ? Smile : state.satisfaction >= 35 ? Meh : Frown;
  const satisfactionColor =
    state.satisfaction >= 60
      ? 'text-[#6FE387]'
      : state.satisfaction >= 35
        ? 'text-[#F5B954]'
        : 'text-[#F27A6E]';

  // V3.2305 population chip 44 portrait like sat/stars,
  // funded by portrait gaps 1->0 (vitals+header, 8) and
  // header px 4->2 per side (4); margin identity in
  // tests/v32305. No chip shrunk, touch rects separate.
  // V3.2292 Instinct live 390x844: settings gear at
  // x=-58 (scrollWidth 416 vs client 358, overflow
  // clip) — level badge + fold button outgrew the old
  // fit model. Portrait spacing compacts below; every
  // control stays in the header, nothing hidden.
  // V3.2389: landscape chips had no touch band — visual
  // 26px (py-1 + icon 16 + border) inside the 44px
  // landscape header. Mirror the stock/FPS sibling band:
  // visual 36 + after ±4 = 44 touch, height-only so the
  // V3.2387 landscape width fit cannot regress.
  // V3.2396: Instinct live hitbox scan measured 42-43px,
  // not 44 — the ::after band positions from the padding
  // box, so the 1px border eats 1px of extension per side
  // (28+2*(8-1)=42, 36+2*(4-1)=42). Every header band
  // grows 1px per side; the rectangle then spans exactly
  // the 44px header (0..44) with zero ticker steal, and
  // menu/advisor pills keep 2px clearance in their 6px
  // gaps. Widths untouched, so the V3.2387 fit holds.
  // V3.2392: landscape width was still unguaranteed —
  // portrait chips and both siblings (stock, FPS) carry
  // min-w-11, chipCls did not; a one-digit chip below sm
  // landscape models ~39px wide. The landscape min-w-11
  // guarantee is a no-op at 844 (chip already ~45px), so
  // the V3.2387 fit holds; it only lifts narrower chips.
  // V3.2397: landscape sm:gap-2 (8px) between chips was a
  // dead strip (Instinct live 8.1px swallowing presses);
  // landscape band extends -inset-x-[5px] = 4px reach past
  // the visual per side (border truth), neighbours meet
  // exactly at gap centre — dead 0, steal 0, no layout.
  // V3.2398: portrait spacer flex-1 (cap only sm+) left
  // a 25px dead strip x90..115 between fold and stock
  // (Instinct live V3.2396). Portrait spacer hidden,
  // stock flex-1 absorbs the slack — dead 0 any width.
  // V3.2404: 360 portrait header overflowed 3px live
  // (Instinct V3.2401/2402: scrollWidth 363, settings
  // x=-2.6 touch 41 wide). Pinned minimum is 356 of 360
  // (padding 4 + 5 chips/stock/fold/settings 8x44), chip
  // content past the 44 floor measured ~8.6. Below 375
  // portrait chips compact px-1->0.5 and gap 2->0: each
  // over-floor chip recovers 6, floor chips stay 44 via
  // min-w-11, recovery >=6 > 4.6 needed; settings left=2,
  // touch 44, steal 0, 390/landscape untouched.
  const chipCls =
    'game-chip relative flex items-center justify-center gap-0.5 sm:gap-1 px-1 min-[400px]:px-1.5 sm:px-2 py-1 shrink-0 max-sm:portrait:gap-[2px] max-sm:portrait:px-1 [@media(max-width:374px)_and_(orientation:portrait)]:!px-0.5 [@media(max-width:374px)_and_(orientation:portrait)]:!gap-0 max-sm:portrait:min-h-[28px] max-lg:landscape:min-h-[36px] max-lg:landscape:min-w-11 after:absolute after:inset-x-0 max-sm:portrait:after:-top-[9px] max-sm:portrait:after:-bottom-[9px] max-lg:landscape:after:-top-[5px] max-lg:landscape:after:-bottom-[5px] max-lg:landscape:after:-inset-x-[5px]';

  // Header-fit (2026-12-06): on phone widths the gold / population
  // numbers render in compact form (1.2M / 99K) once they reach five
  // digits, so a rich late-game treasury can never push the header
  // row off the screen. The full number stays on sm-and-up. Pure
  // display format — the underlying state value is untouched.
  // Header-menus3 fix round (senior review B2): Intl compact rendered
  // 999949 as "999.9K" (~37.4px), leaving only ~5px slack at 360px
  // extremes; compactHeaderNumber caps the text at "999K"-class
  // (~29.8px worst case, truncating, negatives by magnitude), which
  // restores >=12px real margin with no spacing/readability loss.
  const compactNum = compactHeaderNumber;

  return (
    <>
    <header data-ui="top-header" style={{ transform: headerOffsetY ? `translateY(${headerOffsetY}px)` : undefined }} className={`relative z-40 ${headerFolded ? 'h-11 [&>*:not(.header-fold-btn)]:hidden' : ''} min-w-0 max-w-full overflow-x-clip h-[calc(3rem+env(safe-area-inset-top))] [@media(max-width:1023px)_and_(orientation:landscape)]:h-11 max-sm:portrait:h-auto w-full bg-gradient-to-l from-[#14524A] via-[#176355] to-[#0E3A34] text-white border-b-2 border-[#C9962E]/70 px-[max(0.5rem,env(safe-area-inset-left),env(safe-area-inset-right))] max-sm:portrait:px-[max(0.125rem,env(safe-area-inset-left),env(safe-area-inset-right))] sm:px-[max(0.875rem,env(safe-area-inset-left),env(safe-area-inset-right))] pt-[env(safe-area-inset-top)] max-sm:portrait:pt-[max(0.25rem,env(safe-area-inset-top))] max-sm:portrait:pb-[2px] flex items-center gap-0.5 sm:gap-2 max-sm:portrait:gap-0 shrink-0 shadow-[0_2px_14px_rgba(201,150,46,0.45)]"`}>
      {/* Vitals group (RTL right): brand + the four vitals. Portrait
          phones: header row 1 (with badge + gear); actions below form
          row 2 — defect 2 native portrait composition, see header
          comment. Wide screens: one row, groups in DOM order. */}
      {/* V3.2387 Instinct live 844x390: header scrollWidth
          1015 vs 844 (+171 clipped) — portrait compaction
          never applied landscape. Word labels + logo now
          hide max-lg:landscape like portrait; numbers,
          aria-labels and touch stay. */}
      <div data-ui="hud-vitals" className="flex items-center gap-0.5 max-[359px]:gap-px sm:gap-2 max-sm:portrait:gap-0 shrink-0">
        {/* Compact Game Logo (the name lives on the entry screen; on
            phones the mark steps aside so every vital fits the line) */}
        <div className="hidden sm:flex max-lg:landscape:hidden items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-[#C9962E]/20 border border-[#C9962E]/50 flex items-center justify-center text-[#F2CA6B]">
            <Sun className="w-4 h-4" />
          </div>
          <h1 className="hidden 2xl:block text-sm font-extrabold tracking-tight text-[#FBF3DF] whitespace-nowrap">
            {STRINGS.appName}
          </h1>
        </div>

        {/* Gold chip */}
        <button
          type="button"
          onClick={() => onOpenHudDetail?.('gold')}
          aria-label="ذهب الخزينة — اضغط لسجلها" data-tutorial-target="panel:welcome-treasury"
          className={`${chipCls} max-sm:portrait:min-w-11 justify-center bg-[#0E3A34]/80 text-[#F6D377]`}
          title="ذهب الخزينة بس"
        >
          <ResourceIcon resource="gold" className="w-4 h-4 max-sm:portrait:w-3.5 text-[#E6B64B]" />
          <span className="text-xs sm:text-xs font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden max-lg:landscape:hidden">ذهب</span>
          <span className="text-xs font-extrabold tabular-nums-latin">
            <span className="max-sm:hidden">{state.gold}</span>
            <span className="sm:hidden">{compactNum(state.gold)}</span>
          </span>
        </button>

        {/* Population chip */}
        <button
          type="button"
          onClick={() => onOpenHudDetail?.('population')}
          aria-label="السكان — اضغط للسجل المدني"
          className={`${chipCls} max-sm:portrait:min-w-11 justify-center bg-[#0E3A34]/65 text-[#FBF3DF]`}
          title={STRINGS.populationLabel}
        >
          <Users className="w-4 h-4 max-sm:portrait:w-3.5 text-[#F2CA6B]" />
          <span className="text-xs sm:text-xs font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden max-lg:landscape:hidden">سكان</span>
          <span className="text-xs font-bold tabular-nums-latin">
            <span className="max-sm:hidden">{(state.citizens ?? []).length}</span>
            <span className="sm:hidden">{compactNum((state.citizens ?? []).length)}</span>
          </span>
        </button>

        {/* Satisfaction Face Meter — visible at EVERY width (B10 vital) */}
        <button
          type="button"
          onClick={() => onOpenHudDetail?.('satisfaction')}
          data-tutorial-target="panel:satisfaction"
          aria-label={`رضا الناس ${state.satisfaction} من 100 — اضغط للسبب وطريقه`}
          className={`${chipCls} max-sm:portrait:min-w-11 justify-center bg-[#0E3A34]/65`}
          title={`رضا الناس ${state.satisfaction} من 100`}
        >
          <SatisfactionIcon className={`w-4 h-4 max-sm:portrait:w-3.5 ${satisfactionColor}`} />
          <span className="text-xs sm:text-xs font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden max-lg:landscape:hidden">رضا الناس</span>
          <span className="text-xs font-extrabold tabular-nums-latin text-[#FBF3DF]">
            {state.satisfaction}
          </span>
        </button>

        {/* Reputation — star + value at every width; the full five-star
            row joins on xl screens where the line has room for it. */}
        <button
          type="button"
          onClick={() => onOpenHudDetail?.('stars')}
          aria-label={`نجوم المملكة ${starsOrFractionCountAr(stars)} — اضغط لحسابها، والسمعة لوحدها`}
          className={`${chipCls} max-sm:portrait:min-w-11 justify-center bg-[#0E3A34]/65`}
          title={`نجوم المملكة: ${starsOrFractionCountAr(stars)} — تقييم معروض بس (السمعة ${roundedRep} من 100)`}
        >
          <Star className="2xl:hidden w-4 h-4 max-sm:portrait:w-3.5 text-[#E6B64B] fill-[#E6B64B]" />
          <span className="text-xs sm:text-xs font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden max-lg:landscape:hidden">نجوم</span>
          <div className="hidden 2xl:flex items-center gap-0.5">
            {[0, 1, 2, 3, 4].map((idx) => (
              <Star
                key={idx}
                className={`w-3 h-3 ${
                  idx < filledStars
                    ? 'text-[#E6B64B] fill-[#E6B64B]'
                    : 'text-[#437870]'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold tabular-nums-latin text-[#C9E2DC]">
            {stars}
          </span>
        </button>

        {/* Level — fixed in the header (Ahmed 2026-12-14), gold badge
            with the XP progress to the next level under it.
            V3.2352: portrait bar 22px — full content width
            overflowed the pill curve ~4.1px each side. */}
        <button
          type="button"
          onClick={onOpenLevel}
          data-tutorial-target="panel:level-badge"
          className={`${chipCls} flex-col !gap-0 max-sm:portrait:!px-0.5 max-sm:portrait:!py-[2px] max-sm:portrait:!min-h-[36px] max-sm:portrait:min-w-11 max-sm:portrait:after:!-top-[5px] max-sm:portrait:after:!-bottom-[5px] bg-[#C9962E]/20 border border-[#C9962E]/70 text-[#F6D377]`}
          aria-label={`مملكة ${kingdomLevel} · خبرة ${xpLevel} — ${pointsCountAr(playerXp)} من ${pointsCountAr(xpNeeded)} للمستوى التالي`}
          title={`مملكة ${kingdomLevel} · خبرة ${xpLevel} — ${pointsCountAr(playerXp)} من ${pointsCountAr(xpNeeded)} للمستوى التالي`}
        >
          <span className="text-xs max-sm:portrait:text-xs font-black leading-none whitespace-nowrap max-sm:portrait:flex max-sm:portrait:flex-col max-sm:portrait:items-center max-sm:portrait:gap-px">
            {/* V3.2341 Instinct: «مملكة 1» clipped 13px in
                the 44px portrait badge; icon + number lines
                like sibling chips, words stay in aria/title
                and on every wider screen. */}
            <span className="inline-flex items-center gap-0.5"><Medal className="hidden max-sm:portrait:block max-lg:landscape:block w-3.5 h-3.5" aria-hidden="true" /><span className="max-sm:portrait:hidden max-lg:landscape:hidden">مملكة </span><span className="tabular-nums-latin">{kingdomLevel}</span></span><span className="max-sm:portrait:hidden max-lg:landscape:hidden"> · </span><span className="inline-flex items-center gap-0.5"><Sparkles className="hidden max-sm:portrait:block max-lg:landscape:block w-3.5 h-3.5" aria-hidden="true" /><span className="max-sm:portrait:hidden max-lg:landscape:hidden">خبرة </span><span className="tabular-nums-latin">{xpLevel}</span></span>
          </span>
          <span className="mt-0.5 block h-1 w-full min-w-9 max-sm:portrait:w-[22px] max-sm:portrait:min-w-[22px] overflow-hidden rounded-full bg-[#0B2E29]" aria-hidden="true">
            <span className="block h-full bg-[#F5C04E] transition-[width] duration-300" style={{ width: `${xpPct}%` }} />
          </span>
        </button>

      </div>

      {/* Actions group: stock + rating slot + FPS chip. Portrait
          phones: header row 2 at the RTL start, with the settings
          gear joining the same row at the physical left (fix round:
          one shared 44px hit band for every portrait control, see
          header comment); wide screens: inline after the vitals. */}
      <div className="flex items-center gap-0.5 max-[359px]:gap-px sm:gap-2 max-sm:portrait:gap-1 max-sm:portrait:flex-1 shrink-0">
        {/* Stock button — the ONE home of every warehouse resource.
            Opens the stock panel (StockOverlay) listing all resources
            with their real quantities from state.warehouse. */}
        <button
          type="button"
          onClick={onOpenStock}
          aria-label="المخزون" data-tutorial-target="panel:stock-warehouse"
          title="المخزون — كل الموارد وكمياتها"
          className="flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-1 min-h-11 min-w-11 justify-center rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-sm:portrait:gap-1 max-sm:portrait:px-1.5 max-sm:portrait:min-h-[36px] max-sm:portrait:min-w-11 max-sm:portrait:flex-1 max-lg:landscape:min-h-[36px] relative after:absolute after:inset-x-0 max-sm:portrait:after:-top-[5px] max-sm:portrait:after:-bottom-[5px] max-lg:landscape:after:-top-[5px] max-lg:landscape:after:-bottom-[5px] max-lg:landscape:after:-inset-x-[5px]"
        >
          <Warehouse className="w-4 h-4 text-[#F2CA6B]" />
          <span className="max-sm:portrait:hidden max-lg:landscape:hidden">المخزون</span>
        </button>

        {/* Kingdom rating slot — PREPARED ONLY (owner, 2026-12-05:
            «هنعملها بعدين بس جهزها في الهيد»). The rating system does
            not exist yet, so the slot honestly shows a dash: no number,
            no stars, nothing invented. When the system is built it
            fills this exact slot without re-laying-out the header. */}
        <div
          className="hidden 2xl:flex items-center gap-0.5 sm:gap-1 px-0.5 min-[400px]:px-1 sm:px-2 py-0.5 rounded-lg border border-dashed border-[#2C7268]/90 text-[#A7D8CE] shrink-0"
          title="تقييم المملكة — لسه بيجهز، مفيش قيمة بعد"
        >
          <Medal className="w-3.5 h-3.5" />
          <span className="hidden xl:inline text-xs font-bold">
            تقييم المملكة
          </span>
          <span className="text-xs font-bold tabular-nums-latin">—</span>
        </div>

        {/* FPS chip (owner addition, 2026-12-06 11:37 — his explicit
            exception to the 4-stats header rule): the live FPS number
            from App's shared sampler; tapping opens the quality
            choices wired to the governor's manual override — the same
            handler + persisted mode as the Settings control. Panel
            exclusivity: opening its menu closes the clock tip and the
            speed menu, and opening either of those closes this menu. */}
        {qualityMode && qualityTier !== undefined && onQualityModeChange && (
          <FpsChip
            fps={fps ?? null}
            developerMode={isDeveloper}
            qualityMode={qualityMode}
            effectiveTier={qualityTier}
            onQualityModeChange={onQualityModeChange}
            menuOpen={fpsMenuOpen}
            onMenuToggle={() => {
              setFpsMenuOpen((prev) => !prev);
              setClockTipOpen(false);
              setSpeedMenuOpen(false);
              setProStubOpen(false);
            }}
            onMenuClose={() => setFpsMenuOpen(false)}
          />
        )}
      </div>

      {/* Spacer — capped below xl so the header groups stay anchored
          together on phone/tablet widths instead of scattering
          edge-to-edge (owner landscape defect, 2026-12-06 15:24);
          desktop xl keeps the full spread. Portrait phones: a
          zero-height full-width break line between the vitals row
          and the controls row (deterministic two-row composition). */}
      <div className="flex-1 sm:max-w-24 xl:max-w-none max-sm:portrait:hidden" />

      {/* Secondary controls cluster. In the header flow on sm+; on
          phones the SAME cluster becomes a vertical floating toolbar
          over the scene's top-right lane (below the canvas chips, same
          buttons and handlers — a regrouping, not a removal), so the
          header line itself stays one line and never overflows.
          Every 640-1023px width (landscape phones AND tablet
          portrait, defect 2) keeps the SAME floating-column
          arrangement via the media variant — one HUD layout in both
          orientations (decision 134), the column anchored under the
          header instead of stretching the header row past the
          viewport (768px portrait overflowed with it in-flow). */}
      {/* Header-menu2 fold wrapper: below 2xl the cluster floats and
          starts folded to the labelled pill; at 2xl+ the wrapper is
          display:contents so the header row is exactly as before.
          V3.363: the fold used to end at lg, but at 1280px the
          shrink-0 row overflowed the overflow-x-clip header —
          Instinct measured notifications clipped to a 24px bell
          and bourse/settings entirely off-screen, with no second
          route to settings or notifications. Folding below 2xl
          keeps every item reachable through the labelled pill;
          nothing is removed or silently hidden.
          Pill anchors below the header+ticker stack at every width
          (fix round): 72 landscape <lg (stack 66+6, incl. sub-640),
          82 tablet portrait (76+6), 158 phone portrait (below the 44px goals/provinces
          chip row measured live y108-152; V3.1204). */}
      {/* V3.439 Instinct live V3.437: at lg..<2xl the folded pill
          (top 68px, right edge) sat exactly over the 56px icon rail's
          crown button, and the open side menu covered the search
          button below it — presses at their coordinates hit the menu,
          so crown/search "did nothing" for four rounds. Anchor the
          whole cluster left of the rail (64px = 56px rail + 8px gap)
          in that band; below lg the rail is the bottom bar and the
          right-edge anchor is correct. */}
      {/* V3.2472: while a build panel is open (offset
          64 + width 280 from the right rail, App
          z-[60] wrapper over this header z-40
          context) the cluster anchor shifts 288px
          further from the rail so pill row and
          drawer stay visible/tappable; mutually
          exclusive full literals, never competing
          right utilities (V3.440). Phones unchanged:
          the band starts at 1024. */}
      <div className={`shrink-0 max-2xl:fixed max-2xl:top-[68px] max-sm:portrait:top-[var(--scene-top,158px)] [@media(min-width:640px)_and_(max-width:1023px)_and_(orientation:portrait)]:top-[82px] max-lg:right-[max(0.5rem,env(safe-area-inset-right))] ${buildPanelOpen ? '[@media(min-width:1024px)_and_(max-width:3299.98px)]:right-[352px]' : '[@media(min-width:1024px)_and_(max-width:3299.98px)]:right-[64px]'} max-2xl:z-40 max-2xl:flex max-2xl:flex-col max-2xl:items-end max-2xl:gap-1.5 2xl:contents`}>
        {/* V3.1257 Instinct live V3.1245 (390x844): advisor button
            measured 0x0 on main screen (inside folded menu, badge
            unreachable). Now a real 44px touch segment joined to
            the menu pill; advice opens from main screen with no
            extra block. At 2xl the header advisor row carries it. */}
        {/* V3.2511 Instinct: advisor step clipped 3px
            portrait — reclaim chrome, keep touch. */}
        <div className="2xl:hidden flex items-center gap-1.5 max-sm:portrait:gap-1 max-sm:portrait:max-w-[calc(100vw-16px)]">
        <button
          type="button"
          data-ui="menu-pill"
          onClick={() => setSideMenuOpen((prev) => !prev)}
          aria-expanded={sideMenuOpen}
          aria-controls="side-menu"
          aria-label={
            sideMenuOpen
              ? 'إخفاء القائمة'
              : `القائمة — الوقت ${clockText}، ${TIME_SPEED_NAME_AR[timeSpeed]}${sideMenuBadge > 0 ? `، بانتظارك ${alertsCountAr(sideMenuBadge)}` : ''}`
          }
          className="2xl:hidden relative flex items-center gap-1.5 min-h-11 px-3 max-sm:portrait:min-h-9 max-sm:portrait:px-1 max-sm:portrait:gap-0.5 max-sm:portrait:after:absolute max-sm:portrait:after:inset-x-0 max-sm:portrait:after:-inset-y-[5px] rounded-full bg-[#14524A]/95 hover:bg-[#0E3A34] border border-[#C9962E]/60 text-[#FBF3DF] text-xs font-extrabold whitespace-nowrap shadow-xl"
        >
          <Menu className="w-4 h-4 text-[#F2CA6B]" aria-hidden="true" />
          {sideMenuOpen ? (
            <span>إخفاء القائمة</span>
          ) : (
            <>
              <span>القائمة</span>
              <span className="text-xs font-black tabular-nums-latin text-[#A7D8CE]">{clockText}</span>
              <span className="tabular-nums-latin text-[#F2CA6B]">
                {timeSpeed === 0 ? 'متوقف' : `${timeSpeed}×`}
              </span>
              {sideMenuBadge > 0 && (
                <span className="px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight">
                  {sideMenuBadge}
                </span>
              )}
            </>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#A7D8CE] transition-transform ${sideMenuOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        {/* V3.2317: advisor pill portrait visual parity
            with owner-ordered 36px menu pill (V3.1254);
            after band keeps 44px touch. */}
        <button
          type="button"
          data-ui="advisor-touch"
          data-tutorial-target="panel:advisor-goals"
          onClick={() => {
            setSideMenuOpen(false);
            onOpenAdvisor();
          }}
          title="المستشار الملكي"
          aria-label={`المستشار — ${advisorStepAr ?? 'نصائح مملكتك'}${advisorBadge > 0 ? `، بانتظارك ${alertsCountAr(advisorBadge)}` : ''}`}
          className="relative flex items-center gap-1 min-h-11 min-w-11 max-sm:portrait:min-w-0 max-sm:portrait:min-h-9 max-sm:portrait:after:absolute max-sm:portrait:after:inset-x-0 max-sm:portrait:after:-inset-y-[5px] justify-center px-2.5 max-sm:portrait:px-[3px] max-sm:portrait:gap-0.5 rounded-full bg-[#14524A]/95 hover:bg-[#0E3A34] border border-[#C9962E]/60 text-[#FBF3DF] text-xs font-extrabold whitespace-nowrap shadow-xl"
        >
          <Sparkles className="w-4 h-4 text-[#F2CA6B] shrink-0" aria-hidden="true" />
          <span className="shrink-0 leading-[22px]">المستشار</span>
          {advisorStepAr && (
            <span className="text-[#F2CA6B] min-w-0 line-clamp-2 break-words leading-[22px]">· {advisorStepAr}</span>
          )}
          {advisorBadge > 0 && (
            <span className="px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight shrink-0">
              {advisorBadge}
            </span>
          )}
          {hasCriticalBrief && advisorBadge === 0 && (
            <span className="w-2 h-2 rounded-full bg-[#F27A6E] shrink-0" />
          )}
        </button>
        </div>
      {/* V3.2465: portrait gap/padding trims (-44px) so the
          last row «إشعارات» fits the measured 390 drawer
          without scrolling; fuller states scroll over the
          visible parchment rail. */}
      <div id="side-menu" ref={sideMenuRef} data-ui="side-menu" className={`flex items-center gap-1.5 sm:gap-2 shrink-0 max-2xl:flex-col max-2xl:items-stretch max-2xl:gap-1.5 max-2xl:bg-[#14524A]/95 max-2xl:border-2 max-2xl:border-[#C9962E]/70 max-2xl:rounded-3xl max-2xl:px-2.5 max-2xl:py-2.5 max-2xl:shadow-xl max-2xl:w-[min(176px,64vw)] max-2xl:max-h-[min(78dvh,calc(100dvh-186px))] max-sm:portrait:max-h-[min(78dvh,calc(62dvh+49px),calc(100dvh-var(--scene-top,158px)-114px))] [@media(min-width:640px)_and_(max-width:1023px)_and_(orientation:portrait)]:max-h-[min(78dvh,calc(100dvh-200px))] max-2xl:overflow-y-auto parchment-scroll max-sm:portrait:gap-0.5 max-sm:portrait:py-1.5 ${sideMenuOpen ? '' : 'max-2xl:hidden'}`}>
        {/* Day Counter + Living Clock Readout (single source of truth: state.clock) */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setClockTipOpen((prev) => !prev);
              setFpsMenuOpen(false);
            }}
            onBlur={() => setClockTipOpen(false)}
            title={clockTooltipAr}
            aria-label={`${STRINGS.dayLabel(state.day)} — ${clockText} — ${clockTooltipAr}`}
            className="flex flex-col items-center px-2 py-1 rounded-lg bg-[#0E3A34]/75 hover:bg-[#0B2E29] border border-[#2C7268]/70 transition-colors shrink-0 max-2xl:w-full max-2xl:min-h-11 max-2xl:justify-center"
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FBF3DF] whitespace-nowrap leading-none">
              {isNight ? (
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-[#A7D8CE] shrink-0"
                  fill="currentColor"
                >
                  <path d="M11.8 10.6A5.2 5.2 0 0 1 5.4 4.2a5.3 5.3 0 0 1 .4-2A6 6 0 1 0 13.8 10.2a5.3 5.3 0 0 1-2 .4Z" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-[#F2CA6B] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                >
                  <circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" />
                  <path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1" />
                </svg>
              )}
              <span>{STRINGS.dayLabel(state.day)} — </span>
              <span className="tabular-nums-latin">{clockText}</span>
            </div>
            <div className="w-full h-1 bg-[#0B2E29] rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-[#C9962E] transition-[width] duration-300"
                style={{ width: `${dayProgressPct}%` }}
              />
            </div>
          </button>
          {clockTipOpen && (
            <div
              role="tooltip"
              className="absolute left-0 max-2xl:left-auto max-2xl:right-0 top-full mt-1.5 z-40 px-2.5 py-1.5 rounded-lg bg-[#FBF3DF] border border-[#C9962E] text-[#2B2118] text-xs font-bold whitespace-nowrap max-2xl:whitespace-normal max-2xl:max-w-[calc(100vw-2rem)] shadow-md space-y-0.5"
            >
              <div>اليوم في المملكة = ساعة حقيقية واحدة</div>
              <div className="text-[#8A5F12] tabular-nums-latin">
                {nextPrayerLineAr}
              </div>
            </div>
          )}
        </div>

        {/* B13: session time-speed control — sits with the clock it
            governs. Real logic: the chosen speed sets the live tick
            rate (pause / 1x / 2x / 4x) for THIS session only.
            Owner amendment (2026-12-05 20:47, live play): ONE compact
            dropdown mini-list, not side-by-side buttons — the button
            face shows the CURRENT speed state; tapping opens a small
            vertical list of the four options; picking one applies it
            through the same onTimeSpeedChange handler and closes the
            list; focus leaving the control (a tap anywhere else)
            closes it. A control-cluster item, not a header stat.
            Owner amendment (2026-12-05 21:52): the ladder is TIERED —
            free picks pause / 1x / 2x; the PRO rungs (3x–10x) render
            below the divider, locked and badged PRO, and open the PRO
            page rather than applying a speed (see the list body). */}
        <div
          className="relative shrink-0"
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setSpeedMenuOpen(false);
            }
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSpeedMenuOpen((prev) => !prev);
              setFpsMenuOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={speedMenuOpen}
            aria-controls="time-speed-listbox"
            aria-label={`سرعة الزمن: ${TIME_SPEED_NAME_AR[timeSpeed]}`}
            title={`${TIME_SPEED_NAME_AR[timeSpeed]} — ${TIME_SPEED_TRUTH_AR}`}
            className="flex items-center justify-center gap-1 min-w-6 h-8 px-2 rounded-lg bg-[#0E3A34]/75 hover:bg-[#0B2E29] border border-[#2C7268]/70 text-xs font-extrabold tabular-nums-latin text-[#FBF3DF] transition-colors max-2xl:w-full max-2xl:min-h-11"
          >
            <span>سرعة الزمن</span>
            {timeSpeed === 0 ? (
              <>
                <Pause className="w-3 h-3" aria-hidden="true" />
                <span>متوقف</span>
              </>
            ) : (
              <span>{`${timeSpeed}×`}</span>
            )}
            <ChevronDown
              className={`w-3 h-3 text-[#A7D8CE] transition-transform ${speedMenuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {/* Phone overflow (owner live defect, 2026-12-05 23:17):
              below sm the control cluster is fixed at the viewport's
              right edge (max-sm:right-2), so a menu centered on the
              button slides past the edge and its labels clip (the
              owner saw «رعة عادية»). On phones the menu pins its
              right edge to the button (max-sm:right-0, centering off)
              and never exceeds the viewport (max-w cap) — the same
              max-sm: override pattern the clock tooltip next to it
              already uses. Desktop centering is unchanged. */}
          {speedMenuOpen && (
            <div
              id="time-speed-listbox"
              role="listbox"
              aria-label="سرعة الزمن"
              className="absolute left-1/2 -translate-x-1/2 max-2xl:static max-2xl:translate-x-0 max-2xl:w-full max-2xl:max-h-[min(352px,52dvh)] max-2xl:overflow-y-auto max-2xl:overscroll-contain parchment-scroll top-full mt-1.5 z-40 min-w-[148px] max-w-[calc(100vw-1rem)] flex flex-col gap-0.5 p-1 rounded-xl bg-[#0E3A34] border border-[#2C7268] shadow-xl"
            >
              {TIME_SPEED_OPTIONS.filter((s) => s <= FREE_MAX_TIME_SPEED).map((speed) => {
                const isActive = timeSpeed === speed;
                return (
                  <button
                    key={speed}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      onTimeSpeedChange(speed);
                      setSpeedMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 px-2 py-1.5 max-2xl:min-h-11 rounded-lg text-xs font-extrabold whitespace-nowrap max-2xl:whitespace-normal text-right transition-colors ${
                      isActive
                        ? 'bg-[#C9962E] text-[#2B2118]'
                        : 'text-[#A7D8CE] hover:bg-[#0B2E29] hover:text-[#FBF3DF]'
                    }`}
                  >
                    <span className="flex items-center justify-center w-6 tabular-nums-latin">
                      {speed === 0 ? (
                        <Pause className="w-3 h-3" aria-hidden="true" />
                      ) : (
                        `${speed}×`
                      )}
                    </span>
                    <span>{TIME_SPEED_NAME_AR[speed]}</span>
                  </button>
                );
              })}
              {/* Tiered ladder (owner, 2026-12-05 21:52): the PRO rungs
                  (3x–10x) stay VISIBLE in this same list but locked for
                  the free tier — tapping one closes the list and opens
                  the PRO page (today: the placeholder panel below; the
                  preparations line's stub page replaces it at the seam
                  marked in timeSpeed.ts). The tier itself is decided
                  ONLY by isProTier() — until the pro-status field lands,
                  everyone is free and the free cap is 2x. R6 (owner
                  ruling 2026-12-05 22:17, decision 112): every integer
                  rung 1–10 is listed — 3x, 5x–9x joined the PRO rungs;
                  the PRO badge style is unchanged (the official red PRO
                  badge restyle follows the design team's mark). */}
              <div className="my-0.5 h-px bg-[#2C7268]/60" aria-hidden="true" />
              {PRO_TIME_SPEED_RUNGS.map((speed) => {
                const locked = isTimeSpeedRungLocked(speed, isProTier(proTierUser, developerModePref));
                const isActive = timeSpeed === speed;
                return (
                  <button
                    key={`pro-${speed}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    aria-label={locked
                      ? `${speed}× — مقفلة باشتراك PRO، اضغط لمعرفة التفاصيل`
                      : `${speed}× — ${proTimeSpeedNameAr(speed)}`}
                    onPointerDown={() => handleProRungPress(speed, locked)}
                    onClick={() => handleProRungClick(speed, locked)}
                    className={`flex items-center gap-2 px-2 py-1.5 max-2xl:min-h-11 rounded-lg text-xs font-extrabold whitespace-nowrap max-2xl:whitespace-normal text-right transition-colors ${
                      isActive && !locked
                        ? 'bg-[#C9962E] text-[#2B2118]'
                        : 'text-[#A7D8CE]/70 hover:bg-[#0B2E29] hover:text-[#FBF3DF]'
                    }`}
                  >
                    <span className="flex items-center justify-center w-6 tabular-nums-latin">
                      {`${speed}×`}
                    </span>
                    <span>{proTimeSpeedNameAr(speed)}</span>
                    {locked && (
                      <span className="ms-auto flex items-center gap-1 rounded-md border border-[#C9962E]/50 bg-[#C9962E]/15 px-1.5 py-0.5 text-xs font-extrabold text-[#F2CA6B]">
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                        PRO
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* V3.1028 Instinct phone defect: the header «ضبط» button is
            clipped off-screen below 2xl and this floating menu had
            no settings entry, so a phone session had no route to
            Settings. The entry lives inside the menu below 2xl,
            closes it and opens Settings through the same handler;
            at 2xl+ the header button carries it.
            V3.2109: title only meant the tutorial glow (scans
            [aria-label]) never rang this visible row, and folded
            it never entered the scan, so the menu-pill fallback
            could not fire for «افتح الإعدادات» either. Same
            aria-label as the header gear now.
            V3.2463: settings sits above the quality block — as
            the last row it started below the 390 portrait scroll
            fold, touch centre under the dock, no scroll cue;
            quality is secondary and also lives in Settings. */}
        <button
          type="button"
          onClick={() => {
            setSideMenuOpen(false);
            onOpenSettings();
          }}
          aria-label={STRINGS.settingsButton} data-tutorial-target="panel:settings-restart"
          title={STRINGS.settingsButton}
          className="2xl:hidden relative flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
        >
          <Settings className="w-3.5 h-3.5 text-[#F2CA6B]" />
          <span>إعدادات</span>
        </button>

        {/* Graphics quality below lg (header-menus3): the FPS chip
            left the portrait header row (merged into the pill above);
            its quality choices live here, labelled, wired to the
            SAME handler/mode as the chip and Settings. */}
        {qualityMode && qualityTier !== undefined && onQualityModeChange && (
          <div className="2xl:hidden rounded-lg bg-[#0E3A34]/75 border border-[#2C7268]/70 px-2 py-1.5 max-sm:portrait:py-1">
            <div className="text-xs font-extrabold text-[#FBF3DF] leading-snug">
              جودة الرسوم — الآن: {QUALITY_TIER_NAMES_AR[qualityTier]}
              {qualityMode === 'auto' ? ' (تلقائي)' : ' (يدوي)'}
              {' · '}
              <span className="tabular-nums-latin">
                {isDeveloper && typeof fps === 'number' ? `سرعة ${fps}` : `سلاسة اللعب: ${fpsBandLabel(fps)}`}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1">
              {(['auto', 'high', 'medium', 'low'] as QualityMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={qualityMode === mode}
                  onClick={() => onQualityModeChange(mode)}
                  className={`min-h-11 rounded-lg text-xs font-extrabold transition-colors ${
                    qualityMode === mode
                      ? 'bg-[#C9962E] text-[#2B2118]'
                      : 'bg-[#0B2E29] text-[#A7D8CE] hover:text-[#FBF3DF]'
                  }`}
                >
                  {QUALITY_MODE_NAMES_AR[mode]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Shared World Auth & Sync Chip — the account/sign-in entry */}
        <button
          type="button"
          onClick={onOpenSharedWorld}
          title={`العالم المشترك · ${lastSaveLabel}`}
          aria-label={`العالم المشترك · ${lastSaveLabel}`}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
        >
          <Globe className="w-3.5 h-3.5 text-[#A7D8CE]" />
<span>العالم المشترك</span>
          <span className="hidden 2xl:inline text-xs font-bold text-[#A7D8CE]">
            {lastSaveLabel}
          </span>
          {localSaveFailed && (
            <span className="text-xs font-bold text-[#FFB3A7]">
              فشل الحفظ على الجهاز
            </span>
          )}
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              cloudSyncStatus === 'synced'
                ? 'bg-[#6FE387]'
                : cloudSyncStatus === 'pending'
                  ? 'bg-[#F5B954]'
                  : cloudSyncStatus === 'failed'
                    ? 'bg-[#E5484D]'
                    : 'bg-[#8AA6A1]'
            }`}
          />
        </button>

        {/* Market entry always visible (V3.290): a level-1 or local
            player must find the market and its explanation, never a
            silent absence; the overlay explains sign-in when local. */}
        {onOpenMarket && (
          <button
            type="button"
            onClick={onOpenMarket}
            aria-label="السوق العالمي" data-tutorial-target="panel:market-players"
            title="السوق العالمي"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-[#F2CA6B]" />
<span>السوق</span>
          </button>
        )}

        {/* Embassies entry always visible (V3.876, Instinct guest
            evidence): like the market, a guest must find it and its
            sign-in explanation, never a silent absence. */}
        {onOpenEmbassies && (
          <button
            type="button"
            onClick={onOpenEmbassies}
            aria-label="السفارات الثنائية" data-tutorial-target="panel:embassy-ally"
            title="السفارات"
            className="relative flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
          >
            <Handshake className="w-3.5 h-3.5 text-[#A7D8CE]" />
<span>السفارات</span>
            {pendingEmbassyProposals > 0 && (
              <span className="px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight">
                {pendingEmbassyProposals}
              </span>
            )}
          </button>
        )}

        {isOnlineWorld && onOpenWorldMap && (
          <button
            type="button"
            onClick={onOpenWorldMap}
            aria-label="خريطة العالم" data-tutorial-target="panel:world-map"
            title="خريطة العالم"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
          >
            <Compass className="w-3.5 h-3.5 text-[#F2CA6B]" />
<span>الخريطة</span>
          </button>
        )}

        {/* V3.1055: «صندوق الماس» row — Instinct/ChatGPT: the store
            had no menu entry on phone or desktop. Same cluster as
            market/embassies, so it shows in both; press closes
            the menu and opens the store through App's handler. */}
        {onOpenDesignsStore && (
          <button
            type="button"
            onClick={() => {
              setSideMenuOpen(false);
              onOpenDesignsStore();
            }}
            aria-label="صندوق الماس" data-tutorial-target="panel:diamond-referral"
            title="صندوق الماس"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
          >
            <Gem className="w-3.5 h-3.5 text-[#F2CA6B]" />
<span>صندوق الماس</span>
          </button>
        )}

        {/* Royal Advisor Trigger. V3.2107: same dynamic
            aria-label as the below-2xl pill — title only
            meant the tutorial glow (scans [aria-label])
            never rang this visible wide door. */}
        <button
          type="button"
          data-tutorial-target="panel:advisor-goals"
          onClick={onOpenAdvisor}
          title="المستشار الملكي"
          aria-label={`المستشار — ${advisorStepAr ?? 'نصائح مملكتك'}${advisorBadge > 0 ? `، بانتظارك ${alertsCountAr(advisorBadge)}` : ''}`}
          className="relative hidden 2xl:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#C9962E]/60 text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#F2CA6B]" />
<span>المستشار</span>
          {advisorStepAr && (
            <span className="text-[#F2CA6B]">· {advisorStepAr}</span>
          )}
          {advisorBadge > 0 && (
            <span className="px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight">
              {advisorBadge}
            </span>
          )}
          {hasCriticalBrief && advisorBadge === 0 && (
            <span className="w-2 h-2 rounded-full bg-[#F27A6E] shrink-0" />
          )}
        </button>

        {/* Notifications («إشعارات», decision 125 + owner addition 23:28) —
            the entry to the two-stream panel: developer news + what awaits
            the king. Visible to EVERY player (reading is for all); only
            the publish form inside is developer-gated. The badge is the
            combined count (unread dev news + actionable items), computed
            from the last fetch and live local state — it never triggers a
            fetch itself. Sits in the secondary cluster, so on phones it
            joins the same floating vertical toolbar as the advisor and
            the bourse. */}
        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={notificationsUnread > 0 ? `إشعارات — بانتظارك ${noticesCountAr(notificationsUnread)}` : 'إشعارات'} data-tutorial-target="panel:alerts-guide"
            title="إشعارات — أخبار المطوّر وما بانتظار ردّك"
            className="relative flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0E3A34]/85 hover:bg-[#0B2E29] border border-[#2C7268] text-[#FBF3DF] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 max-2xl:min-h-11 max-2xl:justify-start"
          >
            <Bell className="w-3.5 h-3.5 text-[#F2CA6B]" />
<span>إشعارات</span>
            {notificationsUnread > 0 && (
              <span className="px-1.5 py-0.2 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-black tabular-nums-latin leading-tight">
                {notificationsUnread}
              </span>
            )}
          </button>
        )}

        {/* Level 2 Bourse Modal Trigger — open for the developer at
            any level (developer mode: every unlock gate reads open). */}
        {(playerLevel >= 2 || isDeveloper) && (
          <button
            type="button"
            onClick={onOpenBourse}
            aria-label="البورصة" data-tutorial-target="panel:bourse-trade"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#C9962E] max-2xl:min-h-11 max-2xl:justify-start hover:bg-[#D6A43E] text-[#2B2118] text-xs font-extrabold transition-colors whitespace-nowrap shrink-0"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{STRINGS.bourseButton}</span>
          </button>
        )}

      </div>
      </div>

      {/* Developer badge — visible ONLY for the developer's own
          signed-in account, so he always knows developer mode is
          active (all gates open, PRO tier on). No other player or
          guest ever sees it, because there is no path to it. */}
      {isDeveloper && (
        <span
          className="hidden 2xl:flex items-center gap-0.5 sm:gap-1 px-1 sm:px-2 py-0.5 rounded-lg border border-[#C9962E] bg-[#C9962E]/20 text-[#F2CA6B] text-xs font-extrabold whitespace-nowrap shrink-0"
          title="وضع المطوّر مفعّل — كل البوابات مفتوحة وسرعات PRO متاحة"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#F2CA6B]" aria-hidden="true" />
          {/* Header-menu2: no dot-only badge on phones (owner saw an
              unexplained yellow slot); below sm the labelled floating
              dev chip carries this, here dot+word always together. */}
          <span>المطوّر</span>
        </span>
      )}

      {/* Two-mode toggle + console entry (2026-12-06 14:51): visible
          ONLY on the developer account (identity), in both modes — the
          indicator always names the current mode honestly. In «لاعب
          عادي» no other developer affordance renders anywhere.
          Inline in the header on lg+ only: below lg the three labelled
          buttons (~205px, shrink-0) overflow the RTL row off the left
          edge (owner screenshot 2026-12-06 20:58 — «لوحة المطوّر» and
          the settings gear off-screen at 360px), so phones/tablets get
          the floating entry below instead. Same handlers, same gates. */}
      {isDevIdentity && (
        <span className="hidden 2xl:flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-no-fullscreen="true"
            onClick={() => onDeveloperModeChange?.('developer')}
            className={`px-2 py-0.5 rounded-lg border text-xs font-extrabold whitespace-nowrap ${developerModePref === 'developer' ? 'border-[#C9962E] bg-[#C9962E]/30 text-[#F2CA6B]' : 'border-white/20 text-white/60'}`}
          >
            {DEVELOPER_MODE_LABELS_AR.developer}
          </button>
          <button
            type="button"
            data-no-fullscreen="true"
            onClick={() => onDeveloperModeChange?.('player')}
            className={`px-2 py-0.5 rounded-lg border text-xs font-extrabold whitespace-nowrap ${developerModePref === 'player' ? 'border-[#C9962E] bg-[#C9962E]/30 text-[#F2CA6B]' : 'border-white/20 text-white/60'}`}
          >
            {DEVELOPER_MODE_LABELS_AR.player}
          </button>
          {developerModePref === 'developer' && onOpenAdminConsole && (
            <button
              type="button"
              data-no-fullscreen="true"
              onClick={onOpenAdminConsole}
              className="px-2 py-0.5 rounded-lg border border-[#C9962E] text-[#F2CA6B] text-xs font-extrabold whitespace-nowrap"
            >
              لوحة المطوّر
            </button>
          )}
        </span>
      )}

      <button type="button" aria-label="اسحب الشريط لتحريكه" title="اسحب لتحريك الشريط — نقرة مزدوجة للإرجاع"
        onPointerDown={onHeaderDragStart} onPointerMove={onHeaderDragMove}
        onPointerUp={onHeaderDragEnd} onPointerCancel={onHeaderDragEnd}
        onDoubleClick={() => { setHeaderOffsetY(0); try { localStorage.setItem(HEADER_OFFSET_KEY, '0'); } catch { /* best-effort */ } }}
        className="header-fold-btn max-sm:portrait:hidden min-h-11 min-w-11 shrink-0 px-1.5 py-1 rounded-lg border border-[#2C7268] bg-[#0E3A34]/85 text-[#FBF3DF] text-xs font-extrabold cursor-grab touch-none select-none">⠿</button>
      <button type="button" onClick={() => setHeaderFolded((v) => !v)}
        aria-expanded={!headerFolded}
        aria-label={headerFolded ? 'إظهار الشريط' : 'إخفاء الشريط'}
        className="header-fold-btn relative min-h-9 min-w-11 sm:min-h-11 sm:min-w-11 shrink-0 px-2 py-1 rounded-lg border border-[#2C7268] bg-[#0E3A34]/85 text-[#FBF3DF] text-xs font-extrabold whitespace-nowrap after:absolute after:-inset-y-[5px] after:inset-x-0 sm:after:hidden">
        <span aria-hidden="true" className="sm:hidden">{headerFolded ? '▾' : '▴'}</span>
        <span className="max-sm:portrait:hidden">{headerFolded ? 'إظهار الشريط' : 'إخفاء الشريط'}</span>
      </button>
      {/* Settings Trigger — the settings entry: sound, profile editing
          (تغيير البيانات), account + sign-out, golden save, new game. */}
      <button
        type="button"
        data-ui="header-settings"
        onClick={onOpenSettings}
        aria-label={STRINGS.settingsButton} data-tutorial-target="panel:settings-restart"
        title={STRINGS.settingsButton}
        className="flex min-h-9 min-w-11 sm:min-h-11 sm:min-w-11 px-1.5 gap-1 relative after:absolute after:-inset-y-[5px] after:inset-x-0 sm:after:hidden rounded-lg bg-[#0E3A34]/75 hover:bg-[#0B2E29] text-[#FBF3DF] items-center justify-center transition-colors shrink-0"
      >
        <Settings className="w-4 h-4 text-[#F2CA6B]" />
        <span className="text-xs font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden">إعدادات</span>
      </button>
    </header>


    {/* Developer entry below lg (owner defect 2026-12-07): the inline
        toggle/console group cannot fit the phone header row (see above),
        so the developer account gets ONE floating chip above the bottom
        dock, naming the current mode, opening a small menu with the two
        modes + «لوحة المطوّر» (developer mode only). Identity-gated
        exactly like the inline group; normal players never see it. */}
    {isDevIdentity && (
      <div
        className="fixed left-[max(0.5rem,env(safe-area-inset-left))] bottom-[calc(92px+env(safe-area-inset-bottom))] z-50"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setDevMenuOpen(false);
          }
        }}
      >
        {devMenuOpen && (
          <div className="absolute bottom-full left-0 mb-2 w-44 max-w-[calc(100vw-1rem)] flex flex-col gap-1 p-1.5 rounded-xl bg-[#0E3A34] border border-[#C9962E]/60 shadow-xl">
            <button
              type="button"
              data-no-fullscreen="true"
              onClick={() => {
                onDeveloperModeChange?.('developer');
                setDevMenuOpen(false);
              }}
              className={`px-2 py-2 min-h-11 rounded-lg border text-xs font-extrabold whitespace-nowrap ${developerModePref === 'developer' ? 'border-[#C9962E] bg-[#C9962E]/30 text-[#F2CA6B]' : 'border-white/20 text-white/60'}`}
            >
              {DEVELOPER_MODE_LABELS_AR.developer}
            </button>
            <button
              type="button"
              data-no-fullscreen="true"
              onClick={() => {
                onDeveloperModeChange?.('player');
                setDevMenuOpen(false);
              }}
              className={`px-2 py-2 min-h-11 rounded-lg border text-xs font-extrabold whitespace-nowrap ${developerModePref === 'player' ? 'border-[#C9962E] bg-[#C9962E]/30 text-[#F2CA6B]' : 'border-white/20 text-white/60'}`}
            >
              {DEVELOPER_MODE_LABELS_AR.player}
            </button>
            {developerModePref === 'developer' && onOpenAdminConsole && (
              <button
                type="button"
                data-no-fullscreen="true"
                onClick={() => {
                  setDevMenuOpen(false);
                  onOpenAdminConsole();
                }}
                className="px-2 py-2 min-h-11 rounded-lg border border-[#C9962E] text-[#F2CA6B] text-xs font-extrabold whitespace-nowrap"
              >
                لوحة المطوّر
              </button>
            )}
          </div>
        )}
        <button
          type="button"
          data-no-fullscreen="true"
          onClick={() => setDevMenuOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={devMenuOpen}
          className="flex items-center gap-1.5 px-3 py-2 min-h-11 rounded-xl border border-[#C9962E] bg-[#14524A]/95 text-[#F2CA6B] text-xs font-extrabold whitespace-nowrap shadow-xl"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#F2CA6B]" aria-hidden="true" />
          {DEVELOPER_MODE_LABELS_AR[developerModePref]}
          <ChevronDown
            className={`w-3 h-3 transition-transform ${devMenuOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>
    )}

    {/* PRO placeholder panel — SEAM (owner, 2026-12-05 21:52): a
        locked PRO rung in the speed dropdown opens this panel today.
        The preparations (world line) is building the real PRO stub
        page; when it lands, the locked-rung tap routes there instead
        and this panel is deleted. The text promises nothing beyond
        what the owner has declared: the high speed rungs themselves. */}
    {proStubOpen && (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="PRO"
        onClick={() => setProStubOpen(false)}
      >
        <div
          className="panel-rise w-full max-w-xs max-h-[78dvh] overflow-y-auto rounded-2xl border border-[#C9962E]/60 bg-[#0E3A34] p-5 text-center shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9962E]/50 bg-[#C9962E]/15 px-2.5 py-1 text-xs font-extrabold text-[#F2CA6B]">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            PRO
          </span>
          <p className="mt-3 text-sm font-bold leading-relaxed text-[#FBF3DF]">
            {proStubSpeed !== null ? (
              <>
                <span className="block">سرعة {proStubSpeed}× من مزايا اشتراك PRO.</span>
                <span className="block">حسابك الحالي مجاني.</span>
                <span className="block">السرعة القصوى المتاحة 2×.</span>
                <span className="block">صفحة الاشتراك قيد التجهيز.</span>
              </>
            ) : (
              <>
                <span className="block">سرعات الزمن العالية حتى 10×.</span>
                <span className="block">من مزايا اشتراك PRO.</span>
                <span className="block">صفحة الاشتراك قيد التجهيز.</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() => setProStubOpen(false)}
            className="mt-4 min-h-11 rounded-lg bg-[#C9962E] px-4 py-1.5 text-xs font-extrabold text-[#2B2118] transition-colors hover:bg-[#B5851F]"
          >
            إغلاق
          </button>
        </div>
      </div>
    )}
    </>
  );
}
