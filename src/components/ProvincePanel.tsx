import { useEffect, useRef } from 'react';
import {
  Briefcase,
  ChevronDown,
  Compass,
  Flag,
  Home,
  Landmark,
  MapPin,
  ScrollText,
  Tent,
  Users,
  X,
} from 'lucide-react';
import { findPalaceCube } from '../game/production';
import {
  chebyshevDistance,
  formatProvinceTitle,
  getProvinceHousedShare,
  PALACE_PROVINCE_NAME,
} from '../game/provinces';
import type { GameState, Province, ProvinceEventKind } from '../game/types';
import {
  CITIZEN_COUNT_FORMS_AR, HOUSE_COUNT_FORMS_AR, LAND_COUNT_FORMS_AR,
  citizensCountAr, countedNounAr, familiesCountAr, landPlotsCountAr,
  newcomersCountAr, provincesCountAr, vacantSeatsCountAr,
} from '../game/countNounAr';

interface ProvincePanelProps {
  state: GameState;
  isOpen: boolean;
  onToggle: () => void;
  onFlyToProvince: (centerCubeId: number) => void;
  onFlyToCube: (cubeId: number) => void;
  /** V3.890: search press asks for a section by face name. */
  openSectionRequest?: { section: 'camp' | 'events'; nonce: number } | null;
}

const PROVINCE_DOT_CLASS: Record<string, string> = {
  '#14524A': 'bg-[#14524A]',
  '#C9962E': 'bg-[#C9962E]',
  '#6B7D3B': 'bg-[#6B7D3B]',
  '#C27C72': 'bg-[#C27C72]',
  '#4A6B8A': 'bg-[#4A6B8A]',
  '#B85D3B': 'bg-[#B85D3B]',
};

const EVENT_TONE_CLASS: Record<ProvinceEventKind, string> = {
  village_joined: 'bg-[#E9F3E4] border-[#C6DFBC] text-[#285E33]',
  village_defected: 'bg-[#FBEAE8] border-[#E7B6B0] text-[#9E2E22]',
  province_formed: 'bg-[#E8F2F0] border-[#BBD7D2] text-[#14524A]',
  province_dissolved: 'bg-[#F8EFE0] border-[#E3CFA8] text-[#8A5F12]',
  camp_full: 'bg-[#FDF3DF] border-[#E6C37A] text-[#8A5F12]',
};

/**
 * Pure read-only sort helper for Element 4.1 & H4:
 * Sorts provinces by population DESC (ties -> cube count DESC, then centerCubeId ASC).
 */
export function sortProvincesByPopulation(provinces: Province[]): Province[] {
  return [...provinces].sort((a, b) => {
    if (b.population !== a.population) return b.population - a.population;
    if (b.cubeIds.length !== a.cubeIds.length) {
      return b.cubeIds.length - a.cubeIds.length;
    }
    return a.centerCubeId - b.centerCubeId;
  });
}

export function ProvincePanelChip({
  provinceCount,
  pendingArrivals,
  isOpen,
  onToggle,
}: {
  provinceCount: number;
  pendingArrivals: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="الولايات" data-tutorial-target="panel:land-expansion"
      aria-expanded={isOpen}
      aria-controls="province-panel"
      data-ui="provinces-chip"
      className="relative after:absolute after:inset-x-0 after:-inset-y-[7px] min-h-11 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FBF3DF] hover:bg-[#F3E4BE] border border-[#C9962E] text-[#2B2118] text-xs font-extrabold shadow-md transition-colors whitespace-nowrap"
    >
      <Flag className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
      <span>الولايات</span>
      <span className="tabular-nums-latin text-[#14524A]">
        {provinceCount}
      </span>
      {pendingArrivals > 0 && (
        <span className="px-1.5 py-0.5 rounded-md bg-[#C9962E] text-[#2B2118] text-xs font-extrabold tabular-nums-latin">
          +{pendingArrivals}
        </span>
      )}
      <ChevronDown
        className={`w-3.5 h-3.5 text-[#6F5C43] transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
  );
}

export function ProvincePanel({
  state,
  isOpen,
  onToggle,
  onFlyToProvince,
  onFlyToCube,
  openSectionRequest,
}: ProvincePanelProps) {
  const campRef = useRef<HTMLDivElement | null>(null);
  const eventsRef = useRef<HTMLDivElement | null>(null);
  // V3.2435: the search-section request is never cleared in App
  // and this panel never unmounts, so without consumption a
  // manual close/reopen re-ran the landing scroll to the old
  // section instead of opening at the top. Scroll only for a
  // nonce not yet consumed; a repeat search press raises a new
  // nonce and lands again.
  const consumedSectionNonceRef = useRef(0);
  useEffect(() => {
    if (!isOpen || !openSectionRequest) return;
    if (consumedSectionNonceRef.current === openSectionRequest.nonce) return;
    consumedSectionNonceRef.current = openSectionRequest.nonce;
    const target = openSectionRequest.section === 'camp'
      ? campRef.current : eventsRef.current;
    target?.scrollIntoView({ block: 'start' });
  }, [isOpen, openSectionRequest]);
  if (!isOpen) return null;

  const sortedProvinces = sortProvincesByPopulation(state.provinces);
  const palaceCube = findPalaceCube(state.cubes);
  const newestEvents = [...state.provinceEvents].reverse();
  const hasCampActivity =
    state.camp.residentIds.length > 0 || state.pendingArrivals > 0;

  return (
    <section
      dir="rtl"
      id="province-panel" data-ui="province-panel" className="game-panel panel-rise mt-1.5 w-[332px] max-w-[calc(100vw-24px)] max-h-[min(78dvh,calc(100dvh-176px))] max-lg:landscape:max-h-[min(78dvh,calc(100dvh-var(--scene-chips-bottom,128px)-82px))] max-sm:portrait:fixed max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)] max-sm:portrait:left-3 max-sm:portrait:mt-0 max-sm:portrait:max-h-[min(78dvh,calc(100dvh-var(--scene-top,158px)-128px))] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div data-ui="province-hero" className="game-hero m-2 mb-0 flex items-center justify-between px-3 py-2.5 panel-pinned-header">
        <div className="flex items-center gap-1.5">
          <span className="w-11 h-11 rounded-full bg-[#F2CA6B] text-[#14524A] flex items-center justify-center shadow shrink-0"><Flag className="w-6 h-6" /></span>
          <h2 className="text-sm font-extrabold text-white">
            الولايات والقرى
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-white/85 tabular-nums-latin">
            {provincesCountAr(sortedProvinces.length)}
          </span>
          <button
            type="button"
            onClick={onToggle}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto parchment-scroll px-3 py-2.5 space-y-2.5">

      {/* Arrival Camp section always present: search lands here by
          name, so an empty camp states itself instead of vanishing. */}
      <div ref={campRef} className="rounded-xl bg-[#FDF3DF] border border-[#DFB968] p-2.5 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118]">
            <Tent className="w-3.5 h-3.5 text-[#B85D3B]" />
            <span>مخيم الوصول</span>
          </div>
          <span className="text-xs font-extrabold text-[#8A5F12] tabular-nums-latin">
            {state.camp.residentIds.length} / 6
          </span>
        </div>
        {!hasCampActivity && (
          <div className="text-xs font-bold text-[#6F5C43]">
            المخيم فاضي دلوقتي
          </div>
        )}
        {state.pendingArrivals > 0 && (
          <div className="text-xs font-bold text-[#9E2E22]">
            {newcomersCountAr(state.pendingArrivals)} في الطريق
            <div>ومفيش معاد وصول مضمون</div>
          </div>
        )}
        {state.camp.cubeId !== null && (
          <button
            type="button"
            onClick={() => { onToggle(); onFlyToCube(state.camp.cubeId!); }}
            className="mt-0.5 min-h-11 px-3 inline-flex items-center gap-1 rounded-xl bg-[#14524A] text-white text-[12px] font-extrabold"
          >
            <Compass className="w-3 h-3" />
            <span>انتقال إلى المخيم</span>
          </button>
        )}
      </div>

      {/* Provinces list sorted by population DESC */}
      <ul className="space-y-1.5">
        {sortedProvinces.map((prov) => {
          const centerCube = state.cubes[prov.centerCubeId];
          const isPalace = prov.nameAr === PALACE_PROVINCE_NAME;
          const distFromPalace =
            palaceCube && centerCube
              ? chebyshevDistance(centerCube, palaceCube)
              : 0;
          const housedShare = getProvinceHousedShare(
            prov,
            state.cubes,
            state.citizens
          );
          // FIX 1 (complaints bundle): no invented 100% — a province
          // with no citizens shows "—", not a fake full house.
          const housedPct =
            housedShare.total > 0
              ? Math.round(housedShare.ratio * 100)
              : null;
          const dotClass = PROVINCE_DOT_CLASS[prov.color] ?? 'bg-[#14524A]';

          return (
            <li key={prov.id}>
              <button
                type="button"
                aria-label={`اضغط ولاية ${formatProvinceTitle(prov.nameAr)}`} data-tutorial-target="panel:land-expansion:use"
                onClick={() => onFlyToProvince(prov.centerCubeId)}
                className="w-full text-right rounded-xl bg-[#FDF8EC] hover:bg-[#F7EBD0] border border-[#E8D9B5] hover:border-[#C9962E] p-2.5 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 border border-black/20 ${dotClass}`}
                    />
                    <span className="text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words min-w-0">
                      {formatProvinceTitle(prov.nameAr)}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-[#6F5C43] shrink-0">
                    {isPalace
                      ? 'مركز القصر'
                      : `على بُعد ${landPlotsCountAr(distFromPalace)} من القصر`}
                  </span>
                </div>

                {centerCube?.villageName && (
                  <div className="flex items-center gap-1 text-xs font-bold text-[#14524A]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>قرية المركز: {centerCube.villageName}</span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-xs text-[#4E3E2C]">
                  <div className="flex items-center gap-1">
                    <Landmark className="w-3 h-3 text-[#8A5F12] shrink-0" />
                    <span className="tabular-nums-latin font-bold">
                      {prov.cubeIds.length}
                    </span>
                    <span className="text-xs text-[#6F5C43]">{countedNounAr(prov.cubeIds.length, LAND_COUNT_FORMS_AR)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Home className="w-3 h-3 text-[#14524A] shrink-0" />
                    <span className="tabular-nums-latin font-bold">
                      {prov.houseCount}
                    </span>
                    <span className="text-xs text-[#6F5C43]">{countedNounAr(prov.houseCount, HOUSE_COUNT_FORMS_AR)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#14524A] shrink-0" />
                    <span className="tabular-nums-latin font-bold">
                      {prov.population}
                    </span>
                    <span className="text-xs text-[#6F5C43]">{countedNounAr(prov.population, CITIZEN_COUNT_FORMS_AR)}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-[#6F5C43]">السكن</span>
                    <span className="tabular-nums-latin font-bold text-[#14524A]">
                      {housedPct === null ? '—' : `${housedPct}%`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Briefcase className="w-3 h-3 text-[#6F5C43] shrink-0" />
                    <span className="tabular-nums-latin font-bold">
                      {prov.employedCitizens}
                    </span>
                    <span className="text-xs text-[#6F5C43]">
                      موظفون · {vacantSeatsCountAr(prov.vacantSeats)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Tent className="w-3 h-3 text-[#8E2A1F] shrink-0" />
                    <span className="tabular-nums-latin font-bold">
                      {prov.homelessCount}
                    </span>
                    <span className="text-xs text-[#6F5C43]">بلا سكن</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-[#6F5C43]">خاص</span>
                    <span className="tabular-nums-latin font-bold text-[#8A5F12]">
                      {prov.privatePlots}
                    </span>
                  </div>
                </div>

                {prov.waitingHouseholds > 0 && (
                  <div className="flex items-center gap-1 text-xs font-bold text-[#8E2A1F]">
                    <Tent className="w-3 h-3 shrink-0" />
                    <span>
                      أسر منتظرة للسكن: {familiesCountAr(prov.waitingHouseholds)}، منها{' '}
                      {citizensCountAr(state.camp?.residentIds.length ?? 0)} في المخيم
                    </span>
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Province events feed */}
      <div ref={eventsRef} className="pt-1.5 border-t border-[#E3D3AC] space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#2B2118]">
            <ScrollText className="w-3.5 h-3.5 text-[#14524A]" />
            <span>أحداث الولايات</span>
          </div>
          <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
            {newestEvents.length}
          </span>
        </div>

        {newestEvents.length === 0 ? (
          <p className="text-xs text-[#6F5C43] py-1">
            لا توجد أحداث ولايات مسجّلة بعد.
          </p>
        ) : (
          <ul className="space-y-1 max-h-36 overflow-y-auto">
            {newestEvents.map((ev) => {
              const toneClass =
                EVENT_TONE_CLASS[ev.kind] ??
                'bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118]';
              const targetExists =
                ev.centerCubeId >= 0 && ev.centerCubeId < state.cubes.length;

              return (
                <li key={ev.id}>
                  <button
                    type="button"
                    disabled={!targetExists}
                    onClick={() => {
                      if (targetExists) onFlyToCube(ev.centerCubeId);
                    }}
                    className={`w-full min-h-11 text-right rounded-lg border px-2 py-1.5 text-xs leading-snug transition-opacity ${toneClass} ${
                      targetExists ? 'hover:opacity-90' : 'opacity-75 cursor-default'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold">{ev.labelAr}</span>
                      <span className="text-xs font-extrabold shrink-0 opacity-80 tabular-nums-latin">
                        ش {ev.month}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      </div>
    </section>
  );
}
