import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Star, X } from 'lucide-react';
import {
  citizenRegistryStatusAr,
  civilRegistryView,
  kingdomStars,
  peoplePanelFamilies,
  peoplePanelFilter,
  type PeoplePanelFilterId,
  populationDashboard,
  populationRegisteredVisibleTransitionView,
  satisfactionMigrationView,
  satisfactionReasons,
  starsTrustInfluenceView,
  type SatisfactionFixTarget,
} from '../game/hudDetails';
import { computeEmploymentCounts, workingCitizenIds } from '../game/workerCounts';
import { citizenHousingLabelAr } from '../game/houses';
import { citizenFoodNeedVarietyEffectView, foodWaterStockView } from '../game/needs';
import {
  citizensCountAr,
  countedVerbAr,
  familiesCountAr,
  individualsCountAr,
  starsOrFractionCountAr,
} from '../game/countNounAr';
import { formatExactSilverAr, goldLedgerMovementBalanceReasonView } from '../game/goldLedgerView';
import type { GameState } from '../game/types';

export type HudDetailKind = 'gold' | 'population' | 'satisfaction' | 'stars';

const TITLES: Record<HudDetailKind, string> = {
  gold: 'سجل ذهب الخزينة — حركة ورصيد وسبب',
  population: 'لوحة السكان',
  satisfaction: 'رضا الناس: ليه؟ وإزاي تصلحه؟',
  stars: 'النجوم — تقييم، والسمعة لوحدها',
};

/**
 * V3.198 (احمد): tapping a HUD vital opens its real details.
 * Gold -> in/out ledger; satisfaction -> real reasons, tapping a
 * reason fixes/guides to the required place with advice; population
 * -> civil registry; stars -> world impact across all aspects of
 * life (every kingdom starts at 0).
 */
export function HudDetailsPanel({
  kind,
  state,
  onClose,
  onFix,
  onOpenCitizen,
  peopleFilterRequest,
}: {
  kind: HudDetailKind;
  state: GameState;
  onClose: () => void;
  onFix: (target: SatisfactionFixTarget, reasonId?: string) => void;
  onOpenCitizen: (citizenId: number) => void;
  /** V3.889: search press asks for a registry filter by its face
   *  name; nonce makes a repeat press land again. */
  peopleFilterRequest?: { filter: PeoplePanelFilterId; nonce: number } | null;
}) {
  // V3.2417: the four kinds share this one scroll node (hero inside
  // it) and kind switches directly while mounted — header vitals,
  // satisfaction arrears -> gold, search people-filter (nonce) — so
  // reset scrollTop on kind/request before paint, else the new kind
  // opens mid-content with hero/head scrolled away. Internal
  // registry filter keeps place. V3.2410/V3.2415 pattern.
  const hudScrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (hudScrollRef.current) hudScrollRef.current.scrollTop = 0;
  }, [kind, peopleFilterRequest?.nonce]);
  // V3.2432 (team audit condition on V3.2431): the request is
  // never cleared while the panel lives, and PopulationBody
  // remounts on kind switch — without a consumed guard, a
  // manual return to population re-applied the old search
  // filter and jumped to it, breaking V3.2417 top landing.
  // Consume the nonce after the 60ms landing scroll; repeat
  // search presses carry a new nonce and land again. App also
  // clears the request on close (manual reopen starts clean).
  const [consumedPeopleFilterNonce, setConsumedPeopleFilterNonce] =
    useState<number | null>(null);
  const activePeopleFilterRequest =
    peopleFilterRequest &&
    peopleFilterRequest.nonce !== consumedPeopleFilterNonce
      ? peopleFilterRequest
      : null;
  useEffect(() => {
    // V3.2436: leaving population before the 120ms timer fired
    // cancelled consumption, so returning re-landed; consume now.
    if (activePeopleFilterRequest && kind !== 'population') {
      setConsumedPeopleFilterNonce(activePeopleFilterRequest.nonce);
      return;
    }
    if (!activePeopleFilterRequest || kind !== 'population') return;
    const t = setTimeout(() => {
      setConsumedPeopleFilterNonce(activePeopleFilterRequest.nonce);
    }, 120);
    return () => clearTimeout(t);
  }, [kind, activePeopleFilterRequest]);
  // V3.2331: this non-modal panel must not cover the 64px dock.
  // Portrait bottom padding reserves dock + 12; the max-lg cap
  // keeps a full panel at top 76 / bottom dock-top-12 in both
  // orientations. Desktop >=lg keeps the 86dvh cap.
  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/45 p-2 max-sm:pb-[76px] pointer-events-none"
    >
      <div
        role="dialog"
        aria-modal="false"
        aria-label={TITLES[kind]}
        ref={hudScrollRef}
        data-ui="hud-panel" className="game-panel pointer-events-auto w-full max-w-md max-h-[86dvh] max-lg:max-h-[calc(100dvh-152px)] overflow-y-auto p-3 text-[#2B2118]"
      >
        <div data-ui="hud-hero" className="game-hero flex items-center justify-between gap-2 mb-3 px-3 py-2.5">
          <h2 className="text-base font-black text-white">{TITLES[kind]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-full min-h-11 flex items-center justify-center bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {kind === 'gold' && <GoldBody state={state} />}
        {kind === 'population' && (
          <PopulationBody state={state} onOpenCitizen={onOpenCitizen} onFix={onFix} peopleFilterRequest={activePeopleFilterRequest} />
        )}
        {kind === 'satisfaction' && (
          <SatisfactionBody state={state} onFix={onFix} />
        )}
        {kind === 'stars' && <StarsBody state={state} />}
      </div>
    </div>
  );
}

function GoldBody({ state }: { state: GameState }) {
  const view = goldLedgerMovementBalanceReasonView(state);
  return (
    <div>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">{view.titleAr}</div>
        <ul className="space-y-1.5">
          {view.linesAr.map((line) => (
            <li key={line} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center mb-3">
        <div className="rounded-xl bg-[#E3F3E6] border border-[#9CD0A7] p-2">
          <div className="text-xs font-bold">الوارد</div>
          <div className="font-black tabular-nums-latin text-[#2D6E3B]">
            +{formatExactSilverAr(view.inSilver)}
          </div>
        </div>
        <div className="rounded-xl bg-[#FBE7E3] border border-[#E5A79B] p-2">
          <div className="text-xs font-bold">الصادر</div>
          <div className="font-black tabular-nums-latin text-[#9C3A2B]">
            −{formatExactSilverAr(view.outSilver)}
          </div>
        </div>
        <div className="rounded-xl bg-[#EFE2C2] border border-[#C9962E] p-2">
          <div className="text-xs font-bold">خزينة الآن</div>
          <div className="font-black tabular-nums-latin">
            {formatExactSilverAr(view.treasurySilverNow)}
          </div>
        </div>
      </div>
      {view.recentAr.length === 0 ? (
        <p className="text-sm font-bold">لا حركات مسجلة بعد.</p>
      ) : (
        <ul className="space-y-1.5">
          {view.recentAr.map((e) => (
            <li
              key={e.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-white/60 border border-[#E2D3AC] px-2.5 py-2 text-[13px]"
            >
              <span className="font-bold leading-snug">
                {e.labelAr}
                <span className="block text-xs text-[#8A7759] tabular-nums-latin">
                  يوم {e.day}
                </span>
              </span>
              <span
                className={`font-black tabular-nums-latin shrink-0 ${
                  e.signedSilver >= 0 ? 'text-[#2D6E3B]' : 'text-[#9C3A2B]'
                }`}
              >
                {e.amountAr}
              </span>
            </li>
          ))}
        </ul>
      )}
      {view.memoRecentAr.length > 0 && (
        <div className="mt-3">
          <div className="text-xs font-extrabold text-[#6F5C43] mb-1.5">
            تفسيري — لا حركة نقدية
          </div>
          <ul className="space-y-1.5">
            {view.memoRecentAr.map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/40 border border-dashed border-[#C9B98F] px-2.5 py-2 text-[13px]"
              >
                <span className="font-bold leading-snug text-[#6F5C43]">
                  {e.labelAr}
                  <span className="block text-xs text-[#8A7759] tabular-nums-latin">
                    يوم {e.day}
                  </span>
                </span>
                <span className="font-black tabular-nums-latin shrink-0 text-[#6F5C43]">
                  {e.amountAr}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function PopulationBody({
  state,
  onOpenCitizen,
  onFix,
  peopleFilterRequest,
}: {
  state: GameState;
  onOpenCitizen: (citizenId: number) => void;
  onFix: (target: SatisfactionFixTarget) => void;
  peopleFilterRequest?: { filter: PeoplePanelFilterId; nonce: number } | null;
}) {
  // V3.700 (Instinct V3.694): names inline with real filters —
  // hiding them behind a bottom button read as an empty registry.
  const [filter, setFilter] = useState<PeoplePanelFilterId>('all');
  // V3.889: a search result for a registry filter opens the
  // panel on that filter, not wherever it was last left.
  // V3.2431: setting the filter alone never showed it — the
  // filter row sits below hero + population/registry cards +
  // stats grid (depth >1400 vs windows 692 portrait / 238
  // landscape) and V3.2417 resets the panel to top on the
  // nonce, so search «يفتح الفلتر» landed on the dashboard
  // head with the active filter far below the fold. Land ON
  // the filter section, delayed 60ms like advisor-investment
  // so the applied filter/list height settles first. Manual
  // filter presses only setFilter and keep place.
  useEffect(() => {
    if (!peopleFilterRequest) return;
    setFilter(peopleFilterRequest.filter);
    const t = setTimeout(() => {
      document.getElementById('people-filter-section')?.scrollIntoView({ block: 'start' });
    }, 60);
    return () => clearTimeout(t);
  }, [peopleFilterRequest]);
  const { stats, adviceAr } = populationDashboard(state);
  const populationView = populationRegisteredVisibleTransitionView(state);
  const registry = civilRegistryView(state);
  const citizens = state.citizens ?? [];
  const registeredIds = computeEmploymentCounts(
    state.cubes, citizens, state.totalMonths
  ).registeredIds;
  const workingIds = workingCitizenIds(
    state.cubes, citizens, state.totalMonths
  );
  const shown = peoplePanelFilter(citizens, filter, workingIds, state.totalMonths);
  // V3.713: families shows household groups, count = families card.
  const families = peoplePanelFamilies(citizens);
  const citizenRow = (c: (typeof citizens)[number]) => (
    <li key={c.id}>
      <button
        type="button"
        onClick={() => onOpenCitizen(c.id)}
        className="w-full min-h-11 flex items-center justify-between gap-2 rounded-lg bg-white/60 border border-[#E2D3AC] px-2.5 py-2 text-right text-[13px] font-bold"
      >
        <span>{c.name}</span>
        <span className="text-xs text-[#8A7759]">
          {citizenRegistryStatusAr(c, registeredIds, state.totalMonths, workingIds)} ·{' '}
          {citizenHousingLabelAr(c, state.cubes)}
        </span>
      </button>
    </li>
  );
  const FILTERS: Array<{ id: PeoplePanelFilterId; labelAr: string }> = [
    { id: 'all', labelAr: 'الكل' },
    { id: 'workers', labelAr: 'العمال' },
    { id: 'jobless', labelAr: 'بلا عمل' },
    { id: 'sick', labelAr: 'المرضى' },
    { id: 'families', labelAr: 'الأسر' },
  ];

  return (
    <div>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">{populationView.titleAr}</div>
        <ul className="space-y-1.5">
          {populationView.linesAr.map((line) => (
            <li key={line} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {stats.map((stat) => {
          const card = (
            <>
              <span className="block text-[12px] font-bold text-[#6F5C43]">
                {stat.labelAr}
              </span>
              <span className="block text-xl font-black tabular-nums-latin">
                {stat.value}
              </span>
              {stat.adviceAr && (
                <span className="block text-xs font-bold text-[#14524A] leading-snug mt-1">
                  💡 {stat.adviceAr} اضغط يوديك لمكانها ←
                </span>
              )}
            </>
          );
          const cls =
            'rounded-xl bg-white/70 border border-[#E2D3AC] p-2.5 text-right w-full';
          return stat.fix ? (
            <button
              key={stat.id}
              type="button"
              onClick={() => onFix(stat.fix!)}
              className={`${cls} min-h-11`}
            >
              {card}
            </button>
          ) : (
            <div key={stat.id} className={cls}>
              {card}
            </div>
          );
        })}
      </div>
      <p className="text-sm font-bold rounded-xl bg-[#EFE2C2] border border-[#C9962E] p-2.5 mb-3">
        💡 {adviceAr}
      </p>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">السجل المدني — مواطن وعيلة وعمل</div>
        <ul className="space-y-1.5">
          {registry.linesAr.map((line) => (
            <li key={line} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div id="people-filter-section" className="font-black mb-1.5">
        {filter === 'families'
          ? `السجل المدني — ${countedVerbAr(families.length, 'الأسرة', 'الأسرتان', 'الأسر')} (${familiesCountAr(families.length)})`
          : `السجل المدني — ${countedVerbAr(shown.length, 'اسم الناس', 'اسما الناس', 'أسماء الناس')} (${citizensCountAr(shown.length)})`}
      </div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={`min-h-11 px-3 rounded-xl font-black text-sm ${
              filter === f.id
                ? 'bg-[#14524A] text-white border border-[#14524A]'
                : 'bg-[#EFE2C2] text-[#4F3F2B] border border-[#DFC996]'
            }`}
          >
            {filter === f.id ? '✓ ' : ''}{f.labelAr}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p role="status" aria-live="polite" className="text-sm font-bold">لا أحد في هذا الفلتر.</p>
      ) : filter === 'families' ? (
        <div className="space-y-3">
          {families.map((family) => (
            <div key={family.householdId}>
              <div className="font-black text-[13px] mb-1">
                أسرة {family.members[0].name} —{' '}
                {individualsCountAr(family.members.length)}
              </div>
              <ul className="space-y-1.5">{family.members.map(citizenRow)}</ul>
            </div>
          ))}
        </div>
      ) : (
        <ul className="space-y-1.5">{shown.map(citizenRow)}</ul>
      )}
    </div>
  );
}

function SatisfactionBody({
  state,
  onFix,
}: {
  state: GameState;
  onFix: (target: SatisfactionFixTarget, reasonId?: string) => void;
}) {
  const reasons = satisfactionReasons(state);
  const migration = satisfactionMigrationView(state);
  const foodWater = foodWaterStockView(state);
  const citizenFood = citizenFoodNeedVarietyEffectView(state);
  return (
    <div>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">الرضا والهجرة — سبب وطريق</div>
        <ul className="space-y-1.5">
          {migration.linesAr.map((line) => (
            <li key={line} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">{citizenFood.titleAr}</div>
        <ul className="space-y-1.5">
          {citizenFood.linesAr.map((line, i) => (
            <li key={i} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3 mb-3">
        <div className="font-black mb-1.5">الأكل والمية — مخزون وجوع</div>
        <ul className="space-y-1.5">
          {foodWater.linesAr.map((line) => (
            <li key={line} className="text-[13px] font-bold leading-snug whitespace-pre-line">
              {line}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm font-bold mb-2">
        <span className="block">
          الرضا الآن <span className="tabular-nums-latin">{state.satisfaction} من 100</span>.
        </span>
        <span className="block">الأسباب مرتبة من الأضعف.</span>
        <span className="block">اضغط السبب عشان تروح لمكانها.</span>
      </p>
      <ul className="space-y-2">
        {reasons.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              aria-label={`اضغط سبب ${r.labelAr}`} data-tutorial-target="panel:satisfaction:use"
              onClick={() => onFix(r.fix, r.id)}
              className="w-full text-right rounded-xl bg-white/70 border border-[#E2D3AC] p-3 min-h-11"
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-black">{r.labelAr}</span>
                <span className="font-black tabular-nums-latin">{r.score} من 100</span>
              </span>
              <span className="block h-2 rounded-full bg-[#E8DEC8] overflow-hidden my-1.5">
                <span
                  className={`block h-full ${r.score >= 60 ? 'bg-[#4C9A5B]' : r.score >= 35 ? 'bg-[#E0A83C]' : 'bg-[#D95F4B]'}`}
                  style={{ width: `${Math.max(0, Math.min(100, r.score))}%` }}
                />
              </span>
              <span className="block text-[13px] font-bold leading-snug whitespace-pre-line">{r.reasonAr}</span>
              <span className="block text-[12px] text-[#6F5C43] leading-snug mt-1 whitespace-pre-line">
                💡 {r.adviceAr}
              </span>
              <span className="block text-[12px] font-black text-[#14524A] mt-1">
                اضغط يوديك لمكانها ←
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function StarsBody({ state }: { state: GameState }) {
  const { stars, aspects } = kingdomStars(state);
  const view = starsTrustInfluenceView(state);
  return (
    <div>
      <div className="flex items-center justify-center gap-1 mb-1" aria-label={starsOrFractionCountAr(stars)}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Star
            key={i}
            className={`w-8 h-8 ${
              stars >= i + 1
                ? 'text-[#E6B64B] fill-[#E6B64B]'
                : stars >= i + 0.5
                  ? 'text-[#E6B64B] fill-[#E6B64B]/40'
                  : 'text-[#C9B98F]'
            }`}
          />
        ))}
      </div>
      {/* V3.828: intro facts on own short lines (احمد law
          2026-12-17: full details under 12 words) — was one
          17-word paragraph. */}
      <p className="text-center text-sm font-bold mb-3">
        <span className="block">
          <span className="tabular-nums-latin">{starsOrFractionCountAr(stars)}</span> — كل مملكة تبدأ من صفر.
        </span>
        <span className="block">النجوم تقييم من جوانب الحياة، بلا امتياز.</span>
        <span className="block">
          السمعة{' '}
          <span className="tabular-nums-latin">{Math.round(state.reputation)}</span>.
        </span>
      </p>
      <ul className="space-y-2">
        {aspects.map((a) => (
          <li key={a.id} className="rounded-xl bg-white/70 border border-[#E2D3AC] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black">{a.labelAr}</span>
              <span className="font-black tabular-nums-latin">
                {Math.round(a.value * 100)}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#E8DEC8] overflow-hidden my-1.5">
              <div
                className="h-full bg-[#C9962E]"
                style={{ width: `${Math.round(a.value * 100)}%` }}
              />
            </div>
            {/* V3.828: preserve the detail's own line breaks —
                without pre-line culture/trust details read as one
                long visual line. */}
            <div className="text-[12px] font-bold text-[#6F5C43] whitespace-pre-line">{a.detailAr}</div>
          </li>
        ))}
      </ul>
      <ul className="space-y-1.5 mt-3">
        {view.linesAr.map((line, i) => (
          <li
            key={i}
            className="rounded-lg bg-white/60 border border-[#E2D3AC] px-2.5 py-2 text-[12px] font-bold leading-snug whitespace-pre-line"
          >
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
