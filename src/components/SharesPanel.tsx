/**
 * Chain Step 3, element 9 (UX/UI): the share-trading panel — the
 * dedicated surface for the B29 fractional-ownership ledger. Until
 * this panel the faraid engine + AssetShare ledger + shuf'a trading
 * existed with actions but NO UI: the king could not see a shared
 * asset, an open offer, or the shuf'a window anywhere.
 *
 * Natural home (B8): the palace offices — estates are
 * palace-administered, and the palace's own co-ownership fraction is
 * shown on every record (it is real co-ownership, never hidden).
 * Every number here is the ledger's own: fractions are the exact
 * rationals of the record, prices the offers' declared silver.
 * Trades settle through the reducer's spot contracts (تقابض فوري);
 * refusals come back as toasts with their reasons.
 */
import { useMemo, useState } from 'react';
import { CHAIN_INTRO_CARDS } from '../game/chains';
import { cubeHasResidenceRight, INHERITANCE_ADULT_AGE, shareOfferNoBuyerLineAr } from '../game/assetShares';
import { ageYears } from '../game/citizens';
import { STRINGS } from '../game/strings';
import type { GameState } from '../game/types';

interface SharesPanelProps {
  state: GameState;
  onCreateOffer: (
    sellerId: number,
    cubeId: number,
    num: number,
    den: number,
    priceSilver: number
  ) => void;
  onAcceptOffer: (offerId: number, buyerId: number) => void;
  onCancelOffer: (offerId: number, byCitizenId: number) => void;
}

function fracText(num: number, den: number): string {
  if (den === 1) return `${num}`;
  return `${num}/${den}`;
}

function silverText(silver: number): string {
  const gold = Math.floor(silver / 100);
  const rest = silver % 100;
  if (gold > 0 && rest > 0) return `${gold} ذهب و${rest} فضة`;
  if (gold > 0) return `${gold} ذهب`;
  return `${rest} فضة`;
}

export function SharesPanel({
  state,
  onCreateOffer,
  onAcceptOffer,
  onCancelOffer,
}: SharesPanelProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [formCubeId, setFormCubeId] = useState<number | null>(null);
  const [formSellerId, setFormSellerId] = useState<number | null>(null);
  const [formFrac, setFormFrac] = useState<string>('1/2');
  const [formPrice, setFormPrice] = useState<string>('100');
  const [buyerByOffer, setBuyerByOffer] = useState<Record<number, number>>({});

  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'share_trading');
  const citizenById = useMemo(
    () => new Map(state.citizens.map((c) => [c.id, c])),
    [state.citizens]
  );
  const cubeById = useMemo(
    () => new Map(state.cubes.map((c) => [c.id, c])),
    [state.cubes]
  );
  // V3.2258: an estate's origin is deceased by
  // construction, so nameOf falls back to the
  // eternal record's real name before the honest
  // unknown — never an unknown estate owner while
  // the record knows who he was.
  const deceasedById = useMemo(
    () =>
      new Map(
        (state.eternalRecord ?? []).map((r) => [r.citizenId, r.name])
      ),
    [state.eternalRecord]
  );
  // V3.2268: a shareholder/manager who emigrates
  // inside the session stays on this ledger until
  // the next monthly sanitize, so nameOf also
  // reads departureRecord — last well-formed entry
  // wins, malformed entries invent nothing — with
  // a status suffix so a bare name never implies
  // he is still here.
  const departedById = useMemo(() => {
    const byId = new Map<number, string>();
    for (const r of state.departureRecord ?? []) {
      if (
        r && typeof r.citizenId === 'number' &&
        typeof r.name === 'string' && r.name.trim()
      ) byId.set(r.citizenId, r.name);
    }
    return byId;
  }, [state.departureRecord]);
  const nameOf = (id: number | null | undefined): string => {
    if (id === null || id === undefined) return '—';
    const living = citizenById.get(id)?.name;
    if (living) return living;
    const deceased = deceasedById.get(id);
    if (deceased) return `${deceased} · متوفى`;
    const departed = departedById.get(id);
    if (departed) return `${departed} · غادر المملكة`;
    return 'مواطن غير معروف';
  };
  // V3.2259: the eternal record trims to the last
  // 1000 deaths; the name stamped at the record's
  // birth (originName) outlives that trim, so it is
  // the last fallback before the honest unknown.
  const originNameOf = (record: {
    originCitizenId: number;
    originName?: string;
  }): string =>
    citizenById.get(record.originCitizenId)?.name ??
    deceasedById.get(record.originCitizenId) ??
    record.originName ??
    'مواطن غير معروف';
  const assetLabel = (cubeId: number): string => {
    const cube = cubeById.get(cubeId);
    if (!cube) return 'أرض غير معروفة';
    const theme = cube.themeId ?? cube.secondThemeId;
    const themeName = theme ? (STRINGS.themes[theme]?.name ?? 'مبنى') : 'أرض';
    return `${themeName} — ${STRINGS.inspector.cubeTitle(cube.row, cube.col)}`;
  };
  const purseSilver = (id: number): number => {
    const c = citizenById.get(id);
    if (!c) return 0;
    return Math.max(0, Math.floor(c.wealth)) * 100 + Math.min(99.5, Math.max(0, Math.round((c.wageSilver ?? 0) * 2) / 2));
  };
  const isAdult = (id: number): boolean => {
    const c = citizenById.get(id);
    return !!c && ageYears(c, state.totalMonths) >= INHERITANCE_ADULT_AGE;
  };

  const records = state.assetShares ?? [];
  const offers = state.shareOffers ?? [];
  const formRecord = records.find((r) => r.cubeId === formCubeId) ?? records[0];
  const formSellers = formRecord
    ? formRecord.shares.filter((s) => isAdult(s.citizenId))
    : [];
  const formSeller =
    formSellers.find((s) => s.citizenId === formSellerId) ?? formSellers[0];

  return (
    <div data-ui="shares-panel" className="game-panel space-y-2.5 p-2.5 text-xs font-bold text-[#2B2118]">
      <div data-ui="shares-hero" className="game-hero flex items-center justify-between gap-2 rounded-xl px-3 py-2">
        <span className="font-extrabold text-white">سجل الأنصبة — ملكية التركات المشتركة</span>
        {card && (
          <button
            type="button"
            aria-label="ما سجل الأنصبة وتداولها؟"
            aria-expanded={helpOpen}
            aria-controls="shares-help"
            onClick={() => setHelpOpen((v) => !v)}
            className="w-11 h-11 rounded-full shrink-0 border border-[#8A5F12] text-[#8A5F12] text-xs font-extrabold leading-none flex items-center justify-center hover:bg-[#8A5F12] hover:text-white transition-colors"
          >
            ؟
          </button>
        )}
      </div>
      {helpOpen && card && (
        <div id="shares-help" className="p-2 rounded-lg bg-white/70 border border-[#D8BE86] space-y-1">
          <div className="font-extrabold text-[#8A5F12]">{card.titleAr}</div>
          <div>{card.benefitAr}</div>
          <div className="text-[#4F3F2B]">{card.helpAr}</div>
        </div>
      )}

      {records.length === 0 && (
        <p role="status" aria-live="polite" className="text-[#6F5C43]">
          لا حاجات مشتركة بعد؛ تظهر هنا تركة بيت/مشروع بأنصبة الورثة.
        </p>
      )}

      {records.map((record) => (
        <div
          key={record.cubeId}
          className="p-2 rounded-lg bg-[#FBF6E9] border border-[#E3D3AC] space-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold">{assetLabel(record.cubeId)}</span>
            {(() => {
              const cube = cubeById.get(record.cubeId);
              const hasRight =
                cube !== undefined && cubeHasResidenceRight(cube);
              return (
                <span
                  role="status"
                  aria-live="polite"
                  className={hasRight ? 'text-[#2D6E3B]' : 'sr-only'}
                >
                  {hasRight ? 'حق سكن محمي' : 'لا حق سكن محمي'}
                </span>
              );
            })()}
          </div>
          <div role="status" aria-live="polite" className="opacity-80">
            تركة {originNameOf(record)} · الوكيل:{' '}
            {record.managerId !== null ? nameOf(record.managerId) : 'القصر يدير (لا وكيل بالغ)'}
          </div>
          <div role="status" aria-live="polite" className="tabular-nums-latin">
            {record.shares.map((s) => (
              <span key={s.citizenId} className="inline-block ml-2">
                {nameOf(s.citizenId)}: {fracText(s.num, s.den)} (
                {Math.round((s.num / s.den) * 100)}٪)
              </span>
            ))}
            {record.palaceNum > 0 && (
              <span className="inline-block ml-2 text-[#8A5F12]">
                بيت المال (القصر): {fracText(record.palaceNum, record.palaceDen)} (
                {Math.round((record.palaceNum / record.palaceDen) * 100)}٪)
              </span>
            )}
          </div>
        </div>
      ))}

      <div role="status" aria-live="polite" className="sr-only">
        عروض بيع الأنصبة القائمة: {offers.length}
      </div>

      {offers.length > 0 && (
        <div className="space-y-1.5">
          <div className="font-extrabold text-[#8A5F12]">عروض بيع قائمة</div>
          {offers.map((offer) => {
            const inShufa = state.totalMonths <= offer.createdMonth;
            const record = records.find((r) => r.cubeId === offer.cubeId);
            // V3.2271: mirror acceptShareOffer — a home
            // under a residence right trades between
            // co-heirs only for as long as the right
            // stands, shuf'a window or not.
            const offerCube = cubeById.get(offer.cubeId);
            const protectedHome =
              offerCube !== undefined && cubeHasResidenceRight(offerCube);
            const partnersOnly = inShufa || protectedHome;
            const eligibleBuyers = state.citizens.filter((c) => {
              if (c.id === offer.sellerId || !isAdult(c.id)) return false;
              if (purseSilver(c.id) < offer.priceSilver) return false;
              if (partnersOnly) {
                return record?.shares.some((s) => s.citizenId === c.id) ?? false;
              }
              return true;
            });
            const buyerId =
              eligibleBuyers.some((c) => c.id === buyerByOffer[offer.id])
                ? buyerByOffer[offer.id]
                : eligibleBuyers[0]?.id;
            return (
              <div
                key={offer.id}
                className="p-2 rounded-lg bg-white/70 border border-[#E3D3AC] space-y-1"
              >
                <div>
                  {nameOf(offer.sellerId)} يعرض {fracText(offer.num, offer.den)} من{' '}
                  {assetLabel(offer.cubeId)} مقابل {silverText(offer.priceSilver)}
                </div>
                <div role="status" aria-live="polite" className={inShufa ? 'text-[#8A5F12]' : 'opacity-80'}>
                  {protectedHome
                    ? 'بيت محمي بحق سكنى: البيع للشركاء الورثة فقط.'
                    : inShufa
                      ? 'نافذة الشفعة مفتوحة: العرض للشركاء الورثة فقط حتى نهاية هذا الشهر.'
                      : 'العرض مفتوح لأي بالغ قادر — بعقد فوري عند القبول.'}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <select
                    aria-label="المشتري"
                    className="min-h-11 border border-[#C9962E] rounded-xl px-2 py-1 bg-white"
                    value={buyerId ?? ''}
                    onChange={(e) =>
                      setBuyerByOffer((prev) => ({
                        ...prev,
                        [offer.id]: Number(e.target.value),
                      }))
                    }
                  >
                    {eligibleBuyers.length === 0 && (
                      <option value="">لا مشترٍ مؤهل الآن</option>
                    )}
                    {eligibleBuyers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({silverText(purseSilver(c.id))})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!buyerId}
                    onClick={() => buyerId && onAcceptOffer(offer.id, buyerId)}
                    className="min-h-11 px-3 py-1 rounded-xl bg-[#14524A] text-white disabled:opacity-40"
                  >
                    قبول العرض
                  </button>
                  <button
                    type="button"
                    onClick={() => onCancelOffer(offer.id, offer.sellerId)}
                    className="min-h-11 px-3 py-1 rounded-xl border border-[#A83629] text-[#A83629]"
                  >
                    إلغاء العرض
                  </button>
                </div>
                {eligibleBuyers.length === 0 && (() => {
                  const pool = state.citizens.filter((c) =>
                    c.id !== offer.sellerId && isAdult(c.id) &&
                    (!partnersOnly || (record?.shares.some((s) => s.citizenId === c.id) ?? false)));
                  const noBuyerLine = shareOfferNoBuyerLineAr({
                    inShufa,
                    protectedHome,
                    priceSilver: offer.priceSilver,
                    adultCount: pool.length,
                    richestPurseSilver: pool.reduce(
                      (max, c) => Math.max(max, purseSilver(c.id)), 0),
                  });
                  return noBuyerLine ? (
                    <div role="status" aria-live="polite" className="text-[#8E2A1F] tabular-nums-latin">{noBuyerLine}</div>
                  ) : null;
                })()}
              </div>
            );
          })}
        </div>
      )}

      {formRecord && formSeller && (
        <div className="p-2 rounded-lg bg-[#F4E7C8] border border-[#D8BE86] space-y-1.5">
          <div className="font-extrabold text-[#8A5F12]">عرض بيع جديد</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              aria-label="الأصل"
              className="min-h-11 border border-[#C9962E] rounded-xl px-2 py-1 bg-white"
              value={formRecord.cubeId}
              onChange={(e) => {
                setFormCubeId(Number(e.target.value));
                setFormSellerId(null);
              }}
            >
              {records.map((r) => (
                <option key={r.cubeId} value={r.cubeId}>
                  {assetLabel(r.cubeId)}
                </option>
              ))}
            </select>
            <select
              aria-label="البائع"
              className="min-h-11 border border-[#C9962E] rounded-xl px-2 py-1 bg-white"
              value={formSeller.citizenId}
              onChange={(e) => setFormSellerId(Number(e.target.value))}
            >
              {formSellers.map((s) => (
                <option key={s.citizenId} value={s.citizenId}>
                  {nameOf(s.citizenId)} (نصيبه {fracText(s.num, s.den)})
                </option>
              ))}
            </select>
            <select
              aria-label="النصيب المعروض"
              className="min-h-11 border border-[#C9962E] rounded-xl px-2 py-1 bg-white"
              value={formFrac}
              onChange={(e) => setFormFrac(e.target.value)}
            >
              <option value="full">كامل نصيب البائع ({fracText(formSeller.num, formSeller.den)})</option>
              <option value="1/2">1/2 من الأصل</option>
              <option value="1/3">1/3 من الأصل</option>
              <option value="1/4">1/4 من الأصل</option>
              <option value="1/8">1/8 من الأصل</option>
            </select>
            <input
              aria-label="السعر بالفضة"
              type="number"
              min={1}
              className="min-h-11 w-24 border border-[#C9962E] rounded-xl px-2 py-1 bg-white tabular-nums-latin"
              value={formPrice}
              onChange={(e) => setFormPrice(e.target.value)}
            />
            <span>فضة</span>
            <button
              type="button"
              onClick={() => {
                const price = Math.max(1, Math.floor(Number(formPrice) || 0));
                if (formFrac === 'full') {
                  onCreateOffer(formSeller.citizenId, formRecord.cubeId, formSeller.num, formSeller.den, price);
                } else {
                  const [n, d] = formFrac.split('/').map(Number);
                  onCreateOffer(formSeller.citizenId, formRecord.cubeId, n, d, price);
                }
              }}
              className="min-h-11 px-3 py-1 rounded-xl bg-[#8A5F12] text-white"
            >
              سجّل العرض
            </button>
          </div>
          <div className="opacity-80">
            التسجيل يفتح نافذة الشفعة للشركاء حتى نهاية الشهر<br />
            — لا بيع لخارج الشركاء قبل انقضائها،<br />
            وعلى بيت محمي: البيع بين الشركاء فقط.
          </div>
        </div>
      )}
    </div>
  );
}
