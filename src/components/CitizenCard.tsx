import { useEffect, useState } from 'react';
import { BookOpen, Clock, Coins, Compass, Crown, Droplets, Frown, Heart, Home, Lightbulb, MapPin, Meh, MessagesSquare, Navigation, ScrollText, Shirt, Smile, Sparkles, User, Users, Utensils, Wrench, X } from 'lucide-react';
import { CHAIN_INTRO_CARDS } from '../game/chains';
import { explainClassAr } from '../game/classes';
import { ageYears, LAND_REJECTION_REASONS } from '../game/citizens';
import { formatClock, minuteOfDayOf } from '../game/clock';
import { STRINGS } from '../game/strings';
import { computeCitizenMood, explainCitizenDrive, moodBandAr } from '../game/decisions';
import {
  getFamilyView,
  lifeStageLabelAr,
  type FamilyMemberRef,
} from '../game/family';
import {
  citizenClothingView,
  CLOTHING_PURCHASE_RULES_AR,
  getCitizenRenderWardrobe,
} from '../game/wardrobe';
import { citizenClothingPurchaseWearView } from '../game/clothingView';
import { formatCitizenCardHealth } from '../game/health';
import { formatConversationBook } from '../game/conversations';
import { latestDecisionEvidence } from '../game/decisionEvidence';
import { formatRelationshipCircle } from '../game/personality';
import { formatCitizenCardSkills } from '../game/skills';
import { formatSilverAmountAr, getInheritanceReceivedBy } from '../game/inheritance';
import { citizenFoodNeedVarietyEffectView, citizenSatisfactionView, formatCitizenCardNeeds } from '../game/needs';
import { citizenWageAmbitionView } from '../game/payroll';
import { purseExactGold } from '../game/investmentFinance';
import { formatGoldAmountAr } from '../game/silver';
import {
  individualsCountAr, landsOrProjectsCountAr, monthsCountAr,
  outfitsCountAr, pointsCountAr, relativesDeceasedAr,
  relativesLivingAr, yearsCountAr,
} from '../game/countNounAr';
import { citizenOriginView } from '../game/citizenOrigin';
import { computeCitizenInfluence } from '../game/people';
import { DEFECTION_STAGE_AR } from '../game/defection';
import { citizenWorkplaceView } from '../game/workplaceNaming';
import { citizenHousingLabelAr } from '../game/houses';
import { workingCitizenIds } from '../game/workerCounts';
import {
  formatCitizenCardPersonality,
  generateTraits,
} from '../game/personality';
import {
  formatCitizenScheduleLineAr,
  SCHEDULE_CONSTANTS,
} from '../game/schedules';
import type { Citizen, GameState, ThemeId } from '../game/types';

export type CitizenRoleId =
  | 'farmer'
  | 'fisher'
  | 'miner'
  | 'woodcutter'
  | 'baker'
  | 'miller'
  | 'shopkeeper'
  | 'manager'
  | 'man'
  | 'woman'
  | 'child'
  | 'elder'
  | 'police';

export interface CitizenInfo {
  id: number;
  citizenId?: number | null;
  name: string;
  role: CitizenRoleId;
  roleLabelAr: string;
  destinationAr: string;
  moodAr: string;
  moodTone: 'good' | 'neutral' | 'low';
  workThemeId: ThemeId | null;
  prayerStatus?: 'to_prayer' | 'praying' | 'returning' | null;
  /** V3.1054: false = registry file, no body on screen to follow. */
  liveAgent?: boolean;
  x: number;
  z: number;
}

interface CitizenCardProps {
  citizen: CitizenInfo;
  state?: GameState;
  staffedSlots?: Set<string>;
  isFollowing: boolean;
  onToggleFollow: () => void;
  onClose: () => void;
  /** V5 Prompt 10 (E7): navigate to a family member's card (registry id). */
  onSelectCitizen?: (citizenId: number) => void;
}

export function CitizenCard({
  citizen,
  state,
  staffedSlots,
  isFollowing,
  onToggleFollow,
  onClose,
  onSelectCitizen,
}: CitizenCardProps) {
  const [wardrobeHelpOpen, setWardrobeHelpOpen] = useState(false);
  const [classHelpOpen, setClassHelpOpen] = useState(false);
  const [healthHelpOpen, setHealthHelpOpen] = useState(false);
  const [inheritanceHelpOpen, setInheritanceHelpOpen] = useState(false);
  const [familyHelpOpen, setFamilyHelpOpen] = useState(false);
  const [driveHelpOpen, setDriveHelpOpen] = useState(false);
  // V3.2750 slice 9: «الشخصية» alone measured 4408px =
  // 87% of the 5101px Inspector depth (10.88 screens, no
  // internal navigation). It folds first on portrait
  // phones; desktop/landscape keep it open as before.
  const portraitPhone = () => typeof window !== 'undefined' &&
    window.matchMedia(
      '(max-width: 639.5px) and (orientation: portrait)').matches;
  const [personalityOpen, setPersonalityOpen] =
    useState(() => !portraitPhone());
  useEffect(() => {
    setPersonalityOpen(!portraitPhone());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citizen.citizenId, citizen.id]);
  const jumpToSection = (id: string) => {
    if (id === 'citizen-personality') setPersonalityOpen(true);
    requestAnimationFrame(() =>
      document.getElementById(id)
        ?.scrollIntoView({ block: 'start' }));
  };
  const registryCitizen: Citizen | undefined =
    state && typeof citizen.citizenId === 'number'
      ? state.citizens.find((c) => c.id === citizen.citizenId)
      : undefined;

  // Never render a card for a citizen who is no longer in the living registry (deceased/emigrated)
  if (state && typeof citizen.citizenId === 'number' && !registryCitizen) {
    return null;
  }

  const personalityView = registryCitizen
    ? formatCitizenCardPersonality(registryCitizen)
    : null;

  // V3.350: mother nationality / origin, from the recorded snapshot.
  const originView = registryCitizen
    ? citizenOriginView(registryCitizen)
    : null;

  const needsView =
    registryCitizen && state
      ? formatCitizenCardNeeds(registryCitizen, state)
      : null;

  const foodEffectView =
    registryCitizen && state
      ? citizenFoodNeedVarietyEffectView(state, registryCitizen.id)
      : null;

  const wageAmbitionView =
    registryCitizen && state
      ? citizenWageAmbitionView(registryCitizen, state)
      : null;

  // Citizen-profile fix (2026-12-05): his REAL satisfaction and its real
  // drivers — the engine's own formula evaluated for this citizen
  // (needs.ts citizenSatisfactionView), plus his own mood value from
  // his own memories (decisions.ts computeCitizenMood). Before this,
  // the profile carried no per-citizen satisfaction number at all.
  const moodValue =
    registryCitizen && state
      ? computeCitizenMood(registryCitizen, state.totalMonths)
      : null;
  const satisfactionView =
    registryCitizen && state
      ? citizenSatisfactionView(registryCitizen, state, moodValue ?? 0)
      : null;
  // V3.89: this citizen's household defection stage + Arabic reasons.
  const defectionView =
    registryCitizen && state?.defection
      ? state.defection.households[registryCitizen.householdId] ?? null
      : null;

  // Citizen-profile fix (2026-12-05): employment ADDS a section, never
  // replaces the profile — profession, the actual workplace cube's
  // theme, and the employer (the palace for crown jobs; the owning
  // citizen's name for a private business), all read from the same
  // registry record the labor engine writes.
  // V3.638: workplace section reads registered seats only — a
  // demolished/repurposed seat or child holder shows no section,
  // a degraded seat is named stopped (workerCounts law, V3.611).
  const workplaceView =
    registryCitizen && state
      ? citizenWorkplaceView(registryCitizen, state.cubes, state.citizens, state.totalMonths)
      : null;
  // Owner amendment 2026-12-06 (08:03): the FULL long profile for EVERY
  // tappable figure — palace guards and the advisor included. Court
  // staff hold no registry record, so their card renders the same
  // section layout with the truthful staff content each section can
  // honestly carry (kingdom-labelled measures where his mood is derived
  // from the kingdom, explicit "no registry record" lines where a
  // citizen's section would read personal data). Nothing is invented:
  // no fake family, no fake money, no fake personal satisfaction.
  const staffView =
    state && !registryCitizen && (citizen.citizenId === null || citizen.citizenId === undefined)
      ? {
          isAdvisor: citizen.role === 'manager',
          professionAr: citizen.roleLabelAr,
          workplaceAr:
            citizen.workThemeId === 'palace' || citizen.workThemeId === null
              ? (STRINGS.themes.palace?.name ?? 'قصر الحاكم')
              : (STRINGS.themes[citizen.workThemeId]?.name ?? ''),
          employerAr: 'الملك (قصر الحاكم)',
          kingdomSatisfaction: Math.round(state.satisfaction),
          waterScore: Math.round(state.needs.water),
          housingScore: Math.round(state.needs.housing),
          entertainmentScore: Math.round(state.needs.entertainment),
        }
      : null;

  // V5 Prompt 8: the wardrobe section tells the truth about what this
  // citizen owns and wears — the same data his 3D body renders from.
  const wardrobeCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'wardrobe');
  const wardrobeView = registryCitizen
    ? (() => {
        const render = getCitizenRenderWardrobe(registryCitizen, state ? workingCitizenIds(state.cubes, state.citizens, state.totalMonths) : undefined);
        const clothing = citizenClothingView(registryCitizen);
        const tierAr =
          render.tier === 'fine'
            ? 'ملابس فاخرة'
            : render.tier === 'dressed'
              ? 'ملابس أنيقة'
              : render.tier === 'work'
                ? 'ملابس عمل'
                : 'ملابس عادية';
        return { tierAr, ...clothing };
      })()
    : null;
  // V3.341: one honest purchase/wear/wear-out view over the same
  // state the monthly spending pass reads, costed for this citizen.
  const clothingPurchaseView =
    registryCitizen && state
      ? citizenClothingPurchaseWearView(state, {
          citizenId: registryCitizen.id,
          staffedSlots,
        })
      : null;

  // V5 Prompt 9: the class section shows the derived class AND its
  // deciding factors — the same pure derivation the economy runs on.
  const classCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'wealth_classes');
  const classView =
    registryCitizen && state
      ? explainClassAr(
          registryCitizen,
          state.citizens,
          state.cubes,
          state.totalMonths,
          state.privateAds,
          state.investmentContracts
        )
      : null;

  // V5 Prompt 10 (E7): the complete family — real links only, resolved
  // against the living registry and the eternal record (family.ts).
  const familyCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'complete_family');
  const familyView =
    registryCitizen && state
      ? getFamilyView(
          registryCitizen,
          state.citizens,
          state.eternalRecord,
          state.totalMonths
        )
      : null;
  // V3.706: housing label reads the standing building (V3.704 law),
  // not raw homeCubeId — a hotel tenant is lodged, not «بلا سكن».
  const housingLabel =
    registryCitizen && state
      ? citizenHousingLabelAr(registryCitizen, state.cubes)
      : null;
  const stageView =
    registryCitizen && state
      ? {
          labelAr: lifeStageLabelAr(registryCitizen, state.totalMonths),
          age: ageYears(registryCitizen, state.totalMonths),
        }
      : null;

  // V5 Prompt 11 (E7): what this citizen actually inherited, and any
  // inheritance trust the palace still holds for him until adulthood —
  // read from the settled estate records, never estimated.
  const inheritanceCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'inheritance');
  const inheritanceView =
    registryCitizen && state
      ? {
          received: getInheritanceReceivedBy(state.estates, registryCitizen.id),
          // V3.1494: the trust is exact silver; the legacy gold
          // mirror alone hid its silver remainder (and a trust
          // under one gold entirely).
          trustSilver: Math.max(
            0,
            Math.trunc(
              state.inheritanceTrustsSilver?.[registryCitizen.id]
              ?? Math.floor(state.inheritanceTrusts[registryCitizen.id] ?? 0) * 100
            )
          ),
        }
      : null;
  const showInheritance =
    inheritanceView !== null &&
    (inheritanceView.received.length > 0 || inheritanceView.trustSilver > 0);

  // V5 Prompt 12 (E7): the health section — the derived health view
  // (health.ts) with its deciding factors, his illness and its
  // treatment truth. The same pure function the harness audits.
  const healthCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'health');
  const healthView =
    registryCitizen && state
      ? formatCitizenCardHealth(registryCitizen, state.totalMonths, state.prices, state.cubes, state.citizens)
      : null;

  // Mega-audit Tier 6 (F1): the skills section — levels earned by
  // real months of practice (skills.ts), the same numbers the pace
  // formula multiplies by. Hidden until the first skill is earned.
  const skillsView = registryCitizen
    ? formatCitizenCardSkills(registryCitizen)
    : null;

  // Mega-audit Tier 6 (F3): the relationship circle — peer bonds from
  // shared work and prayer (personality.ts), kin excluded (the family
  // section owns them). Hidden until the first real bond exists.
  const circleView =
    registryCitizen && state
      ? formatRelationshipCircle(registryCitizen, state.citizens)
      : null;

  // Mega-audit Tier 6 (conversation seed): the citizen's open book —
  // every conversation he took part in, newest first, each line
  // composed from a real state value at the time it was held.
  const bookView =
    registryCitizen && state
      ? formatConversationBook(
          registryCitizen, state.citizens, state.cubes,
          state.totalMonths, state.eternalRecord,
          state.departureRecord)
      : null;

  // V5 Prompt 10 (E6, B12): the why-line — generated from the actual
  // drive weights (decisions.ts), the same numbers the harness audits.
  // Close-readiness (2026-12-09): one visible monthly AI decision
  // with its recorded evidence (decisionLog read side; null hides).
  const decisionView =
    registryCitizen && state
      ? latestDecisionEvidence(state.decisionLog, registryCitizen.id)
      : null;

  const driveCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'citizen_drive');
  const driveView =
    registryCitizen && state
      ? explainCitizenDrive(registryCitizen, state)
      : null;

  const renderFamilyMember = (m: FamilyMemberRef) => (
    <div
      key={`${m.relationAr}-${m.citizenId}`}
      className="flex items-center justify-between gap-2"
    >
      <span className="text-[#6F5C43]">{m.relationAr}</span>
      {m.alive && onSelectCitizen ? (
        <button
          type="button"
          onClick={() => onSelectCitizen(m.citizenId)}
          className="min-h-11 inline-flex items-center font-extrabold text-[#14524A] underline decoration-dotted underline-offset-4 hover:text-[#1B685E] transition-colors"
        >
          {m.name}
          {m.ageYears !== null ? ` · ${yearsCountAr(m.ageYears)}` : ''}
        </button>
      ) : (
        <span className="font-extrabold text-[#2B2118]">
          {m.name}
          {!m.alive
            ? ' · متوفى'
            : m.ageYears !== null
              ? ` · ${yearsCountAr(m.ageYears)}`
              : ''}
        </span>
      )}
    </div>
  );

  let scheduleLineAr: string | null = null;
  if (citizen.prayerStatus === 'to_prayer') {
    scheduleLineAr = 'في طريقه إلى المسجد للصلاة';
  } else if (citizen.prayerStatus === 'praying') {
    scheduleLineAr = 'يصلّي في المسجد';
  } else if (citizen.prayerStatus === 'returning') {
    scheduleLineAr = 'عائد من الصلاة';
  } else if (state) {
    if (registryCitizen) {
      scheduleLineAr = formatCitizenScheduleLineAr(
        registryCitizen,
        state,
        staffedSlots
      );
    } else if (citizen.role === 'police') {
      scheduleLineAr = `حراسة يومية ${formatClock(SCHEDULE_CONSTANTS.SLEEP_END_MINUTE)}–${formatClock(SCHEDULE_CONSTANTS.SLEEP_START_MINUTE)}`;
    } else {
      const synthAge =
        citizen.role === 'child' ? 9 : citizen.role === 'elder' ? 62 : 28;
      const synthJobCube =
        citizen.workThemeId !== null
          ? state.cubes.find(
              (c) =>
                c.owner === 'player' &&
                (c.themeId === citizen.workThemeId ||
                  c.secondThemeId === citizen.workThemeId)
            )?.id ?? null
          : null;
      const synthBirthMonth = state.totalMonths - synthAge;
      const synthetic: Citizen = {
        id: citizen.id,
        name: citizen.name,
        gender: citizen.role === 'woman' ? 'f' : 'm',
        birthMonth: synthBirthMonth,
        householdId: 0,
        homeCubeId: null,
        spouseId: null,
        parentIds: null,
        jobCubeId: citizen.role === 'child' ? null : synthJobCube,
        jobThemeId:
          citizen.role === 'child' || synthJobCube === null
            ? null
            : citizen.workThemeId,
        wealth: 0,
        attrs: {
          physical: 50,
          professional: 50,
          social: 50,
          health: 50,
          intelligence: 50,
        },
        traits: generateTraits(citizen.id, synthBirthMonth),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: false,
        housingRequestMonth: null,
      };
      scheduleLineAr = formatCitizenScheduleLineAr(
        synthetic,
        state,
        staffedSlots
      );
    }
  }
  const MoodIcon =
    citizen.moodTone === 'good'
      ? Smile
      : citizen.moodTone === 'neutral'
        ? Meh
        : Frown;

  const moodClass =
    citizen.moodTone === 'good'
      ? 'text-[#2D6E3B]'
      : citizen.moodTone === 'neutral'
        ? 'text-[#8A5F12]'
        : 'text-[#A83629]';

  return (
    <div className="space-y-3">
      <div data-ui="citizen-hero" className="game-hero panel-sticky-header -mx-3 px-3 -mt-3 pt-3 pb-3 text-[#FBF3DF]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#C9962E] border-2 border-[#F2CA6B] text-[#2B2118] flex items-center justify-center shrink-0 shadow-lg">
              <User className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black line-clamp-2 break-words">{citizen.name}</h3>
              <div className="text-xs font-bold text-[#F2CA6B]">{citizen.roleLabelAr}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-[#FBF3DF] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span data-ui="mood-chip" className="game-chip inline-flex items-center gap-1 bg-[#FBF3DF] px-2.5 py-1 text-xs font-black text-[#14524A]">
            <MoodIcon className="w-4 h-4" /> مزاجه: {citizen.moodAr}
          </span>
          {satisfactionView && (
            <span className="game-chip inline-flex items-center gap-1 bg-[#C9962E] px-2.5 py-1 text-xs font-black text-[#2B2118]">
              <Heart className="w-4 h-4" /> رضاه <span className="tabular-nums-latin">{satisfactionView.personalScore} من 100</span>
            </span>
          )}
        </div>
      </div>

      {personalityView && (
        <nav data-ui="citizen-section-nav" aria-label="أقسام المواطن"
          className="flex gap-1.5">
          {([['citizen-satisfaction', 'رضاه وعمله'],
            ['citizen-personality', 'الشخصية'],
            ['citizen-follow', 'تتبعه']] as const).map(
            ([id, label]) => (
              <button key={id} type="button"
                onClick={() => jumpToSection(id)}
                className="min-h-11 flex-1 rounded-xl border border-[#C9962E] bg-[#F4E7C8] px-2 text-xs font-extrabold text-[#2B2118]">
                {label}
              </button>
            ))}
        </nav>
      )}

      {/* Live destination */}
      <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2">
        <div className="flex items-start gap-2 text-xs font-bold text-[#2B2118]">
          <Navigation className="w-3.5 h-3.5 text-[#14524A] shrink-0 mt-0.5" />
          <span className="leading-snug">{citizen.destinationAr}</span>
        </div>

        {scheduleLineAr && (
          <div className="flex items-start gap-2 pt-1.5 border-t border-[#EFE3C5] text-xs font-bold text-[#4F3F2B]">
            <Clock className="w-3.5 h-3.5 text-[#8A5F12] shrink-0 mt-0.5" />
            <span className="leading-snug">
              <span className="text-[#6F5C43]">جدوله اليوم: </span>
              <span className="tabular-nums-latin">{scheduleLineAr}</span>
            </span>
          </div>
        )}

        {citizen.citizenId !== null && citizen.citizenId !== undefined ? (
          <div className="flex items-center gap-2 pt-1.5 border-t border-[#EFE3C5] text-xs font-bold">
            <MoodIcon className={`w-4 h-4 shrink-0 ${moodClass}`} />
            <span className={moodClass}>{citizen.moodAr}</span>
          </div>
        ) : (
          // Not a registry citizen (the advisor — palace guards are
          // registry citizens since 2026-12-06 and take the full
          // profile path above): court
          // staff, with no personal record to show. The card says so
          // plainly instead of dressing the kingdom-wide satisfaction
          // fallback up as this person's own mood.
          <div className="flex items-center gap-2 pt-1.5 border-t border-[#EFE3C5] text-xs font-bold text-[#6F5C43]">
            <User className="w-4 h-4 shrink-0" />
            <span>من طاقم القصر — ليس مواطنًا مسجلًا، فلا ملف شخصي له</span>
          </div>
        )}
      </div>

      {/* Citizen-profile fix (2026-12-05): his real satisfaction with its
          real drivers, and his work — shown for EVERY registry citizen,
          employed or not. Employment adds the work rows; it never
          replaces the profile. */}
      {satisfactionView && (
        <div id="citizen-satisfaction" className="scroll-mt-[120px] p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5 text-xs font-bold text-[#4F3F2B]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Heart className="w-3.5 h-3.5 text-[#A83A5C] shrink-0" />
              <span>رضاه الشخصي</span>
            </span>
            <span className="text-sm font-extrabold text-[#2B2118] tabular-nums-latin">
              {satisfactionView.personalScore} من 100
            </span>
          </div>
          <div data-ui="need-tiles" className="grid grid-cols-2 gap-1.5">
            {[
              { label: 'غذاؤه', value: satisfactionView.foodScore, Icon: Utensils, bar: 'bg-[#7A9A3D]' },
              { label: 'الماء', value: satisfactionView.waterScore, Icon: Droplets, bar: 'bg-[#2E7FA8]' },
              { label: 'سكنه', value: satisfactionView.housingScore, Icon: Home, bar: 'bg-[#B46A32]' },
              { label: 'راحته', value: satisfactionView.entertainmentScore, Icon: Sparkles, bar: 'bg-[#C9962E]' },
            ].map(({ label, value, Icon, bar }) => (
              <div key={label} className="rounded-xl bg-white/60 border border-[#E3D3AC] px-2 py-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-xs font-black text-[#4F3F2B]"><Icon className="w-3.5 h-3.5 text-[#14524A]" />{label}</span>
                  <span className="text-xs font-black tabular-nums-latin text-[#2B2118]">{value} من 100</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[#E5D5B2] overflow-hidden">
                  <div data-need-bar className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-0.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">أثر مزاجه ورأيه</span>
              <span className="tabular-nums-latin">{satisfactionView.effectiveFeelingDelta > 0 ? `+${satisfactionView.effectiveFeelingDelta}` : satisfactionView.effectiveFeelingDelta}</span>
            </div>
            {satisfactionView.capReasonAr && (
              <div className="pt-1 border-t border-[#EFE3C5] text-[#9E2E22]">{satisfactionView.capReasonAr}</div>
            )}
            {moodValue !== null && (
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EFE3C5]">
                <span className="text-[#6F5C43]">مزاجه من ذكرياته</span>
                <span className="tabular-nums-latin">
                  {moodBandAr(moodValue)} ({moodValue > 0 ? `+${pointsCountAr(moodValue)}` : pointsCountAr(moodValue)})
                </span>
              </div>
            )}
          </div>
          {defectionView && defectionView.stage > 0 && (
            <div className="pt-1.5 border-t border-[#EFE3C5] space-y-0.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9E2E22]">ولاء أسرته</span>
                <span className="font-extrabold text-[#9E2E22]">
                  {DEFECTION_STAGE_AR[defectionView.stage]} ({defectionView.score} من 100)
                </span>
              </div>
              {defectionView.reasonsAr.map((reasonAr, i) => (
                <div key={i} className="text-[#6F5C43]">{reasonAr}</div>
              ))}
            </div>
          )}
          {workplaceView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] space-y-0.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6F5C43]">مهنته</span>
                <span className="font-extrabold text-[#2B2118]">{workplaceView.professionAr}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6F5C43]">مكان عمله</span>
                <span className="font-extrabold text-[#2B2118]">{workplaceView.workplaceAr}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6F5C43]">يعمل لدى</span>
                <span className="font-extrabold text-[#2B2118]">{workplaceView.employerAr}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Court staff (guard / advisor): the same long profile, section
          for section — with truthful staff content, never a thin
          name+mood card (owner amendment 2026-12-06 08:03). */}
      {staffView && (
        <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5 text-xs font-bold text-[#4F3F2B]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Heart className="w-3.5 h-3.5 text-[#A83A5C] shrink-0" />
              <span>رضاه الشخصي</span>
            </span>
            <span className="text-sm font-extrabold text-[#2B2118]">
              {citizen.moodAr}
            </span>
          </div>
          <div className="space-y-0.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">رضا المملكة (مقياس مزاج طاقم القصر)</span>
              <span className="tabular-nums-latin">{staffView.kingdomSatisfaction} من 100</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">الماء (على مستوى المملكة)</span>
              <span className="tabular-nums-latin">{staffView.waterScore} من 100</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">سكنه هو</span>
              <span className="tabular-nums-latin">{staffView.housingScore} من 100</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">ترفيهه وراحته</span>
              <span className="tabular-nums-latin">{staffView.entertainmentScore} من 100</span>
            </div>
            <div className="pt-1 border-t border-[#EFE3C5] text-[#6F5C43]">
              من طاقم القصر — لا سجل احتياجات شخصيًا<br />
              له في سجل المواطنين، فمزاجه يُقاس على رضا<br />
              المملكة كما هو مبيّن.
            </div>
          </div>
          <div className="pt-1.5 border-t border-[#EFE3C5] space-y-0.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">مهنته</span>
              <span className="font-extrabold text-[#2B2118]">{staffView.professionAr}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">مكان عمله</span>
              <span className="font-extrabold text-[#2B2118]">{staffView.workplaceAr}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#6F5C43]">يعمل لدى</span>
              <span className="font-extrabold text-[#2B2118]">{staffView.employerAr}</span>
            </div>
          </div>
        </div>
      )}

      {staffView && (
        <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2 text-xs font-bold text-[#4F3F2B]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Sparkles className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
              <span>الشخصية</span>
            </span>
            <span className="text-xs text-[#6F5C43]">من طاقم القصر</span>
          </div>
          <div className="flex items-start gap-2 pt-1.5 border-t border-[#EFE3C5]">
            <BookOpen className="w-3.5 h-3.5 text-[#6F5C43] shrink-0 mt-0.5" />
            <span className="leading-snug">
              <span className="text-[#6F5C43]">آخر ذكرى: </span>
              <span>لا ذكريات مسجلة — ليس مواطنًا في سجل المواطنين</span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5]">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Crown className="w-3.5 h-3.5 text-[#B58119] shrink-0" />
              <span>رأيه في الملك</span>
            </span>
            <span className="font-extrabold text-[#2B2118]">
              {staffView.isAdvisor ? 'يقدّم المشورة للملك في قصره' : 'يخدم الملك في قصره'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5]">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Heart className="w-3.5 h-3.5 text-[#A83A5C] shrink-0" />
              <span>الأسرة</span>
            </span>
            <span className="font-extrabold text-[#2B2118]">
              لا أسرة مسجلة له في سجل المواطنين
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5]">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Coins className="w-3.5 h-3.5 text-[#8A6414] shrink-0" />
              <span>ماله</span>
            </span>
            <span className="font-extrabold text-[#2B2118]">
              لا مال مسجلًا باسمه في سجل المواطنين
            </span>
          </div>
        </div>
      )}

      {/* V3.350: الأصل والجنسية — born here / documented mother
          kingdom (country, her king, her coordinates) / من الإمبراطورية */}
      {originView && (
        <div className="p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-1.5 text-xs font-bold text-[#4F3F2B]">
          <div className="flex items-center gap-1.5 text-[#6F5C43]">
            <Compass className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
            <span>{originView.titleAr}</span>
          </div>
          {originView.linesAr.map((line) => (
            <div key={line} className="leading-snug whitespace-pre-line">
              {line}
            </div>
          ))}
        </div>
      )}

      {/* Personality, last memory & opinion of the king (living registry citizens) */}
      {personalityView && (
        <details id="citizen-personality"
          data-ui="citizen-personality"
          open={personalityOpen}
          onToggle={(e) =>
            setPersonalityOpen(e.currentTarget.open)}
          className="scroll-mt-[120px] p-2.5 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] text-xs">
          <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2">
            <span aria-hidden className="shrink-0 text-[#8A5F12]">
              {personalityOpen ? '▴' : '▾'}
            </span>
            <span className="flex items-center gap-1.5 font-bold text-[#6F5C43] shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
              <span>الشخصية</span>
            </span>
            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {personalityView.distinctiveTraits.length > 0 ? (
                personalityView.distinctiveTraits.map((t) => (
                  <span
                    key={t.axis}
                    className="px-2 py-0.5 rounded-md bg-[#F4E7C8] border border-[#DFC996] text-xs font-extrabold text-[#4F3F2B]"
                  >
                    {t.labelAr}
                  </span>
                ))
              ) : (
                <span className="text-xs font-bold text-[#6F5C43]">
                  {personalityView.traitsFallbackAr}
                </span>
              )}
            </div>
          </summary>
          <div className="space-y-2 pt-1.5">

          <div className="flex items-start gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B]">
            <BookOpen className="w-3.5 h-3.5 text-[#6F5C43] shrink-0 mt-0.5" />
            <span className="leading-snug">
              <span className="text-[#6F5C43]">آخر ذكرى: </span>
              <span>{personalityView.lastMemoryAr}</span>
            </span>
          </div>

          {/* Causes-UI sandbox (Chain-4 defect ع-4): the recorded land
              denial, read back exactly as the engine recorded it — the
              king's chosen reason and the theme it cools down. Shown
              only when a denial is actually on record. */}
          {registryCitizen?.deniedLandReason &&
            (() => {
              const reasonLabel = LAND_REJECTION_REASONS.find(
                (r) => r.id === registryCitizen.deniedLandReason
              )?.labelAr;
              if (!reasonLabel) return null;
              const themeName = registryCitizen.deniedLandTheme
                ? STRINGS.themes[registryCitizen.deniedLandTheme]?.name
                : undefined;
              return (
                <div className="flex items-start gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B]">
                  <MapPin className="w-3.5 h-3.5 text-[#A83629] shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    <span className="text-[#6F5C43]">
                      رفض طلب أرض مسجل:{' '}
                    </span>
                    <span>
                      {themeName ? `${themeName} — ` : ''}السبب المسجل:{' '}
                      {reasonLabel}
                    </span>
                  </span>
                </div>
              );
            })()}

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold">
            <span className="flex items-center gap-1.5 text-[#6F5C43]">
              <Crown className="w-3.5 h-3.5 text-[#B58119] shrink-0" />
              <span>رأيه في الملك</span>
            </span>
            <span
              className={`font-extrabold tabular-nums-latin ${
                personalityView.opinionTone === 'positive'
                  ? 'text-[#B58119]'
                  : personalityView.opinionTone === 'negative'
                    ? 'text-[#A83629]'
                    : 'text-[#6F5C43]'
              }`}
            >
              {personalityView.opinionBandAr} ({personalityView.opinionSignedText})
            </span>
          </div>

          {registryCitizen && state && (
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold">
              <span className="text-[#6F5C43]">نفوذه ووزن رأيه</span>
              <span className="font-extrabold tabular-nums-latin text-[#4F3F2B]">
                {Math.round(computeCitizenInfluence(registryCitizen, state.citizens, state.cubes, state.totalMonths))} من 100
              </span>
            </div>
          )}

          {needsView && (
            <div className="flex items-start gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B]">
              <Utensils className="w-3.5 h-3.5 text-[#2D6E3B] shrink-0 mt-0.5" />
              <span className="leading-snug">
                <span className="text-[#6F5C43]">احتياجاته: </span>
                <span className="tabular-nums-latin">{needsView.needsLineAr}</span>
              </span>
            </div>
          )}

          {foodEffectView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-0.5 text-xs">
              <div className="text-[#6F5C43]">{foodEffectView.titleAr}</div>
              {foodEffectView.linesAr.map((line, i) => (
                <div key={i} className="leading-snug whitespace-pre-line">{line}</div>
              ))}
            </div>
          )}

          {needsView?.preferredVenueNameAr && (
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#EFE3C5] font-bold">
              <span className="flex items-center gap-1.5 text-[#6F5C43]">
                <MapPin className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
                <span>مكانه المفضل</span>
              </span>
              <span className="font-extrabold text-[#2B2118]">
                {needsView.preferredVenueNameAr}
              </span>
            </div>
          )}

          {wardrobeView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <Shirt className="w-3.5 h-3.5 text-[#5B2A63] shrink-0" />
                  <span>خزانة ملابسه</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    {wardrobeView.tierAr}
                  </span>
                  {wardrobeCard && (
                    <button
                      type="button"
                      aria-label="ما خزانة ملابس المواطن؟"
                      aria-expanded={wardrobeHelpOpen}
                      aria-controls="citizen-wardrobe-help"
                      onClick={() => setWardrobeHelpOpen((v) => !v)}
                      className="min-h-11 min-w-11 rounded-full border border-[#5B2A63] text-[#5B2A63] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#5B2A63] hover:text-white transition-colors"
                    >
                      ؟
                    </button>
                  )}
                </span>
              </div>
              <div className="text-xs leading-snug text-[#6F5C43] whitespace-pre-line">
                {wardrobeView.outfitAr}
              </div>
              {/* Chain Step 3, chain-plan element 5 (leather → shoes):
                  the feet — a bought pair with its wear, or barefoot. */}
              <div className="text-xs leading-snug text-[#6F5C43] whitespace-pre-line">
                {wardrobeView.shoesAr}
              </div>
              {clothingPurchaseView && (
                <div className="p-2 rounded-lg bg-white/70 border border-[#D3BCD6] text-xs font-bold text-[#3E2344] space-y-1">
                  <div className="font-extrabold">{clothingPurchaseView.titleAr}</div>
                  {clothingPurchaseView.linesAr.map((line, i) => (
                    <div key={`${i}-${line}`} className="leading-snug">{line}</div>
                  ))}
                </div>
              )}
              {wardrobeHelpOpen && wardrobeCard && (
                <div id="citizen-wardrobe-help" className="p-2 rounded-lg bg-[#F6EFF6] border border-[#D3BCD6] text-[#3E2344] space-y-1">
                  <div className="font-extrabold text-[#5B2A63]">{wardrobeCard.titleAr}</div>
                  {/* V3.1471: wardrobe benefit carries a real break. */}
                  <div className="whitespace-pre-line">{wardrobeCard.benefitAr}</div>
                  <div className="text-[#4F3F2B] whitespace-pre-line">{wardrobeCard.helpAr}</div>
                  {CLOTHING_PURCHASE_RULES_AR.split('\n').map((line) => (
                    <div key={line} className="text-[#4F3F2B]">{line}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {classView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <Coins className="w-3.5 h-3.5 text-[#8A6414] shrink-0" />
                  <span>طبقته الاقتصادية</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    {classView.labelAr}
                  </span>
                  {classCard && (
                    <button
                      type="button"
                      aria-label="ما طبقته الاقتصادية؟"
                      aria-expanded={classHelpOpen}
                      aria-controls="citizen-class-help"
                      onClick={() => setClassHelpOpen((v) => !v)}
                      className="min-h-11 min-w-11 rounded-full border border-[#8A6414] text-[#8A6414] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A6414] hover:text-white transition-colors"
                    >
                      ؟
                    </button>
                  )}
                </span>
              </div>
              {/* V3.797: each class reason on its own visual line —
                  joining them made one 24-word line (احمد law). */}
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                {classView.reasonsAr.map((reason, i) => (
                  <div key={i}>{reason}</div>
                ))}
              </div>
              {classHelpOpen && classCard && (
                <div id="citizen-class-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#8A6414]">{classCard.titleAr}</div>
                  <div>{classCard.benefitAr}</div>
                  <div>{classCard.helpAr}</div>
                </div>
              )}
            </div>
          )}

          {healthView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <Heart className="w-3.5 h-3.5 text-[#B03A2E] shrink-0" />
                  <span>صحته</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    {healthView.bandAr} — {healthView.score} من 100
                  </span>
                  {healthCard && (
                    <button
                      type="button"
                      aria-label="ما صحة المواطن؟"
                      aria-expanded={healthHelpOpen}
                      aria-controls="citizen-health-help"
                      onClick={() => setHealthHelpOpen((v) => !v)}
                      className="min-h-11 min-w-11 rounded-full border border-[#B03A2E] text-[#B03A2E] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#B03A2E] hover:text-white transition-colors"
                    >
                      ؟
                    </button>
                  )}
                </span>
              </div>
              {/* V3.796: each health factor on its own visual line —
                  joining them made one 30+ word line (احمد law). */}
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                {healthView.factorsAr.map((factor, i) => (
                  <div key={i}>{factor}</div>
                ))}
              </div>
              {healthView.illnessLineAr && (
                <div className="text-xs leading-snug font-extrabold text-[#B03A2E] whitespace-pre-line">
                  {healthView.illnessLineAr}
                </div>
              )}
              {healthView.treatmentLineAr && (
                <div className="text-xs leading-snug text-[#6F5C43] whitespace-pre-line">
                  {healthView.treatmentLineAr}
                </div>
              )}
              {healthHelpOpen && healthCard && (
                <div id="citizen-health-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#8A6414]">{healthCard.titleAr}</div>
                  <div>{healthCard.benefitAr}</div>
                  <div>{healthCard.helpAr}</div>
                </div>
              )}
            </div>
          )}

          {showInheritance && inheritanceView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <ScrollText className="w-3.5 h-3.5 text-[#8A6414] shrink-0" />
                  <span>الميراث</span>
                </span>
                {inheritanceCard && (
                  <button
                    type="button"
                    aria-label="ما ميراث المواطن؟"
                    aria-expanded={inheritanceHelpOpen}
                    aria-controls="citizen-inheritance-help"
                    onClick={() => setInheritanceHelpOpen((v) => !v)}
                    className="min-h-11 min-w-11 rounded-full border border-[#8A6414] text-[#8A6414] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A6414] hover:text-white transition-colors"
                  >
                    ؟
                  </button>
                )}
              </div>
              {inheritanceView.received.map((r) => (
                <div
                  key={`${r.fromCitizenId}-${r.settledMonth}`}
                  className="text-xs leading-snug text-[#6F5C43]"
                >
                  <span className="block">ورث عن {r.fromName} ({r.relationAr}):</span>
                  {r.silver > 0 && (
                    <span className="block">
                      {r.inTrust
                        ? `${formatSilverAmountAr(r.silver)} أمانة لدى القصر`
                        : formatSilverAmountAr(r.silver)}
                    </span>
                  )}
                  {r.cubeIds.length > 0 && (
                    <span className="block">{landsOrProjectsCountAr(r.cubeIds.length)}</span>
                  )}
                  {r.outfitCount > 0 && (
                    <span className="block">{outfitsCountAr(r.outfitCount)}</span>
                  )}
                </div>
              ))}
              {inheritanceView.trustSilver > 0 && (
                <div className="text-xs leading-snug text-[#8A6414]">
                  <span className="block">أمانة ميراث محفوظة لدى قصر الشعب.</span>
                  <span className="block">حتى الرشد: {formatSilverAmountAr(inheritanceView.trustSilver)}.</span>
                  <span className="block">لا تُنفق قبل بلوغه 18.</span>
                </div>
              )}
              {inheritanceHelpOpen && inheritanceCard && (
                <div id="citizen-inheritance-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#8A6414]">{inheritanceCard.titleAr}</div>
                  <div>{inheritanceCard.benefitAr}</div>
                  <div>{inheritanceCard.helpAr}</div>
                </div>
              )}
            </div>
          )}

          {driveView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <Lightbulb className="w-3.5 h-3.5 text-[#8A5F12] shrink-0" />
                  <span>لماذا يفعل ما يفعل؟</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    مزاجه: {driveView.moodBandAr}
                  </span>
                  {driveCard && (
                    <button
                      type="button"
                      aria-label="ما دافع المواطن ومزاجه؟"
                      aria-expanded={driveHelpOpen}
                      aria-controls="citizen-drive-help"
                      onClick={() => setDriveHelpOpen((v) => !v)}
                      className="min-h-11 min-w-11 rounded-full border border-[#8A5F12] text-[#8A5F12] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A5F12] hover:text-white transition-colors"
                    >
                      ؟
                    </button>
                  )}
                </span>
              </div>
              {/* V3.827: preserve the drive line's breaks — without
                  pre-line the browser swallowed them into one long
                  visual line (احمد law 2026-12-17). */}
              <div className="text-xs leading-snug text-[#6F5C43] whitespace-pre-line">
                {driveView.lineAr}
              </div>
              {driveHelpOpen && driveCard && (
                <div id="citizen-drive-help" className="p-2 rounded-lg bg-[#FBF3DF] border border-[#E3C878] text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#8A5F12]">{driveCard.titleAr}</div>
                  <div>{driveCard.benefitAr}</div>
                  <div>{driveCard.helpAr}</div>
                </div>
              )}
            </div>
          )}

          {familyView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#6F5C43]">
                  <Heart className="w-3.5 h-3.5 text-[#A83A5C] shrink-0" />
                  <span>الأسرة</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-[#2B2118]">
                    {stageView
                      ? `${stageView.labelAr} · ${yearsCountAr(stageView.age)}`
                      : ''}
                  </span>
                  {familyCard && (
                    <button
                      type="button"
                      aria-label="ما أسرة المواطن؟"
                      aria-expanded={familyHelpOpen}
                      aria-controls="citizen-family-help"
                      onClick={() => setFamilyHelpOpen((v) => !v)}
                      className="min-h-11 min-w-11 rounded-full border border-[#A83A5C] text-[#A83A5C] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#A83A5C] hover:text-white transition-colors"
                    >
                      ؟
                    </button>
                  )}
                </span>
              </div>
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6F5C43]">أهل البيت</span>
                  <span className="font-extrabold text-[#2B2118]">
                    {individualsCountAr(familyView.householdSize)}
                    {housingLabel ? ` · ${housingLabel}` : ''}
                  </span>
                </div>
                <div className="text-[#6F5C43]">العدد يشمل صاحب البطاقة</div>
                {familyView.kinOutsideHousehold > 0 && (
                  <div className="text-[#6F5C43]">
                    {relativesLivingAr(familyView.kinOutsideHousehold)}
                  </div>
                )}
                {familyView.deceasedKin > 0 && (
                  <div className="text-[#6F5C43]">
                    {relativesDeceasedAr(familyView.deceasedKin)}
                  </div>
                )}
                {familyView.spouse && renderFamilyMember(familyView.spouse)}
                {familyView.parents.map(renderFamilyMember)}
                {familyView.children.map(renderFamilyMember)}
                {familyView.householdOthers.map(renderFamilyMember)}
                {!familyView.spouse &&
                  familyView.parents.length === 0 &&
                  familyView.children.length === 0 &&
                  familyView.householdOthers.length === 0 && (
                    <div>يعيش وحده — لا أقارب معروفون في المملكة</div>
                  )}
                {familyView.minorWithoutAdult && (
                  <div className="text-[#A83629]">
                    طفل بلا بالغ في بيته — يحتاج وصيًا
                  </div>
                )}
              </div>
              {familyHelpOpen && familyCard && (
                <div id="citizen-family-help" className="p-2 rounded-lg bg-[#FBEDF2] border border-[#E3B3C3] text-[#4F3F2B] space-y-1">
                  <div className="font-extrabold text-[#A83A5C]">{familyCard.titleAr}</div>
                  <div className="whitespace-pre-line">{familyCard.benefitAr}</div>
                  <div className="whitespace-pre-line">{familyCard.helpAr}</div>
                </div>
              )}
            </div>
          )}

          {/* Board repair V1: the citizen's money — gold wealth plus
              his held silver fraction from silver-exact wage
              settlement (real money, shown, never invisible). */}
          {registryCitizen && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B]">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#6F5C43]">ماله</span>
                <span className="font-extrabold text-[#2B2118]">
                  {formatGoldAmountAr(purseExactGold(registryCitizen))}
                </span>
              </div>
            </div>
          )}

          {/* V3.305: wage, ambition and saving — the same sources
              settlement and spending use (payroll.ts view). */}
          {wageAmbitionView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-0.5 text-xs">
              <div className="text-[#6F5C43]">راتبه وطموحه وادخاره</div>
              {wageAmbitionView.linesAr.map((line) => (
                <div key={line} className="leading-snug whitespace-pre-line">{line}</div>
              ))}
            </div>
          )}

          {/* Mega-audit Tier 6 (F1): earned skills */}
          {skillsView && skillsView.length > 0 && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center gap-1.5 text-[#6F5C43]">
                <Wrench className="w-3.5 h-3.5 text-[#8A6D1F] shrink-0" />
                <span>المهارات</span>
              </div>
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                {skillsView.map((row) => (
                  <div
                    key={row.themeId}
                    className="flex items-center justify-between gap-2"
                  >
                    <span>{row.themeAr}</span>
                    <span className="font-extrabold text-[#2B2118]">
                      مستوى {row.level} · ممارسة {monthsCountAr(row.practiceMonths)}
                    </span>
                  </div>
                ))}
                {/* V3.978: skill only speeds production — no
                    promotion or hiring priority beside the level. */}
                <div>المهارة تسرّع الإنتاج بس؛ مش ترقية ولا أولوية تعيين.</div>
              </div>
            </div>
          )}

          {/* Mega-audit Tier 6 (F3): the peer relationship circle */}
          {circleView && circleView.length > 0 && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center gap-1.5 text-[#6F5C43]">
                <Users className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
                <span>دائرة العلاقات</span>
              </div>
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                {circleView.map((entry) => (
                  <button
                    key={entry.citizenId}
                    type="button"
                    onClick={() => onSelectCitizen?.(entry.citizenId)}
                    className="min-h-11 w-full flex items-center justify-between gap-2 text-right hover:bg-[#F7EFDA] rounded-md px-2 py-0.5 transition-colors"
                  >
                    <span className="line-clamp-2 break-words min-w-0">{entry.name}</span>
                    <span className="font-extrabold text-[#2B2118] shrink-0">
                      {entry.bandAr} · {entry.score}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Close-readiness: latest monthly decision + evidence */}
          {decisionView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center gap-1.5 text-[#6F5C43]">
                <Lightbulb className="w-3.5 h-3.5 text-[#8A6D1F] shrink-0" />
                <span>قراره الشهري — لماذا؟</span>
                <span className="mr-auto text-xs">شهر {decisionView.month + 1}</span>
              </div>
              <div className="text-xs leading-snug text-[#6F5C43] space-y-0.5">
                <div className="font-extrabold text-[#2B2118]">{decisionView.actionAr}</div>
                {decisionView.factorsAr.length > 0 && (
                  <div>
                    <div>الأدلة:</div>
                    {decisionView.factorsAr.map((f, i) => (
                      <div key={i}>{f}</div>
                    ))}
                  </div>
                )}
                <div>{decisionView.outcomeAr}</div>
              </div>
            </div>
          )}

          {/* V3.647 (Instinct V3.644): the conversation book is
              always findable on the citizen card — honest empty
              state until the first real conversation is recorded. */}
          {bookView && (
            <div className="pt-1.5 border-t border-[#EFE3C5] font-bold text-[#4F3F2B] space-y-1">
              <div className="flex items-center gap-1.5 text-[#6F5C43]">
                <MessagesSquare className="w-3.5 h-3.5 text-[#5B4A8A] shrink-0" />
                <span>{STRINGS.conversations.title}</span>
              </div>
              {bookView.length === 0 && (
                <div className="text-xs leading-snug text-[#6F5C43]">
                  {STRINGS.conversations.empty}
                </div>
              )}
              <div className="space-y-1.5">
                {bookView.map((record) => (
                  <div
                    key={record.id}
                    className="p-2 rounded-lg bg-[#F4F0FB] border border-[#D8CFF0] text-xs leading-snug text-[#4F3F2B] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#5B4A8A]">
                        {record.topicAr} — مع {record.otherName}
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {record.resolved && (
                          <span className="rounded-full bg-[#E9F3E4] border border-[#C6DFBC] text-[#285E33] px-1.5 py-0.5 text-xs font-extrabold">
                            ✅ تم حلها
                          </span>
                        )}
                        <span className="text-[#6F5C43]">شهر {record.month + 1}</span>
                      </span>
                    </div>
                    {record.lines.map((line, i) => (
                      <div key={i} className="flex gap-1.5">
                        <span className="font-extrabold text-[#2B2118] shrink-0">
                          {line.speakerName}:
                        </span>
                        <span className="whitespace-pre-line">{line.textAr}</span>
                      </div>
                    ))}
                    <div className="text-[#6F5C43]">
                      {record.affinityDelta > 0
                        ? `تقاربت العلاقة بعد هذا الحديث (+${pointsCountAr(record.affinityDelta)})`
                        : record.affinityDelta < 0
                          ? `تباعدت العلاقة بعد هذا الحديث (-${pointsCountAr(Math.abs(record.affinityDelta))})`
                          : 'لم تتغير العلاقة بعد هذا الحديث'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          </div>
        </details>
      )}

      {/* Follow toggle — only a body on screen can be followed
          (V3.1054 registry file has none; no dead promise). */}
      {citizen.liveAgent !== false && (
      <button
        id="citizen-follow"
        type="button"
        aria-label="تتبع المواطن"
        aria-pressed={isFollowing}
        onClick={onToggleFollow}
        className={`w-full min-h-11 py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors border ${
          isFollowing
            ? 'bg-[#C9962E] hover:bg-[#D6A43E] border-[#A87A1F] text-[#2B2118]'
            : 'bg-[#14524A] hover:bg-[#1B685E] border-[#14524A] text-white'
        }`}
      >
        <Compass className="w-3.5 h-3.5" />
        <span>{isFollowing ? '✓ ' : ''}{isFollowing ? 'إيقاف التتبع' : 'تتبع'}</span>
      </button>
      )}
    </div>
  );
}
