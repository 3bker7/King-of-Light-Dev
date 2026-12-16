import { CalendarDays, CalendarRange, CheckCircle2, ChevronDown, Circle, Coins, Gem, Gift, Lock, Sparkles, Swords, Target, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { pressClaimId, releaseRejectedClaims, releaseStaleClaim } from '../game/claimRetry';
import { claimPressFundingSpendView, goalRewardCostAr, loginDayHourView, monthlyRewardsView, openGoalCards, openGoalRewardCostSilver, type OpenGoalPeriod, type OpenGoalRewardKind } from '../game/openGoals';
import { inviteCodeVerificationRewardView } from '../game/inviteView';
import { realDayKey } from '../game/kingsCoin';
import { objectiveDisplay } from '../game/objectiveDisplay';
import { STRINGS, nameOrFallbackAr } from '../game/strings';
import type { GameState } from '../game/types';
import { levelXpUnlockView, mainObjectiveLevelFromState, personalGoalChoices, personalGoalMetric, playerLevelFromState, xpForLevel } from '../game/personalGoals';

interface ObjectivesProps {
  state: GameState;
  isOpen: boolean;
  onToggle: () => void;
  onSelectObjective: (objectiveId: string) => void;
  onChoosePersonalGoal?: (category: string) => void;
  onDeferPersonalGoal?: () => void;
  onClaimGoalReward?: (claimId: string) => void;
  onClaimPersonalGoal?: () => void;
  onClaimObjective?: (objectiveId: string) => void;
  embedded?: boolean;
  /** V3.339: own invite number + account state (App-owned). */
  ownPlayerId?: string;
  signedIn?: boolean;
}

export function ObjectivesChip({
  state,
  isOpen,
  onToggle,
}: {
  state: GameState;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const dailyCards = openGoalCards(state.openGoals, state.citizens.filter((c) => c.jobCubeId !== null).length, Date.now(), 0).filter((c) => c.period === 'daily');
  const dailyDone = dailyCards.filter((c) => c.claimed).length;
  return (
    <button type="button" onClick={onToggle} aria-label="أهداف اليوم" className="relative after:absolute after:inset-x-0 after:-inset-y-[7px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FBF3DF] hover:bg-[#F3E4BE] border border-[#C9962E] text-[#2B2118] text-xs font-extrabold shadow-md transition-colors whitespace-nowrap">
      <Target className="w-3.5 h-3.5 text-[#14524A] shrink-0" /><span>أهداف اليوم</span><span className="tabular-nums-latin text-[#14524A]">{dailyDone}/{dailyCards.length}</span>
      <ChevronDown
        className={`w-3.5 h-3.5 text-[#6F5C43] transition-transform duration-150 ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
  );
}

export function Objectives({
  state,
  isOpen,
  onToggle,
  onSelectObjective,
  onChoosePersonalGoal,
  onDeferPersonalGoal,
  onClaimGoalReward,
  onClaimPersonalGoal,
  onClaimObjective,
  embedded = false,
  ownPlayerId,
  signedIn,
}: ObjectivesProps) {
  const playerLevel = playerLevelFromState(state);
  const mainObjectiveLevel = mainObjectiveLevelFromState(state);
  const currentObjectives = state.objectives.filter(
    (obj) => obj.level === mainObjectiveLevel
  );
  const completedCount = currentObjectives.filter((o) => o.completed).length;
  // V3.194 (احمد): daily/weekly/monthly goals + challenge missions
  // as real cards with tabs — phone-first, 44px targets.
  const [tab, setTab] = useState<OpenGoalPeriod>('daily');
  // V3.286: a pressed claim disables at once, so a fast second tap
  // can never dispatch again (or land on the next card that slid
  // into its place). If the treasury could not cover it the goal
  // stays ready and the button re-enables for a later retry.
  // V3.317: the release no longer depends only on the openGoals
  // object changing identity. A synchronous ref guard rejects a
  // repeat tap before re-render; the outcome effect also watches
  // toasts (the rejection message), and a timer releases a press
  // that produced no state change at all — but only while the goal
  // is still ready, so a paid claim is never re-armed.
  const [pressedClaims, setPressedClaims] = useState<string[]>([]);
  const pressedRef = useRef<string[]>([]);
  const readyRef = useRef<string[]>(state.openGoals?.ready ?? []);
  readyRef.current = state.openGoals?.ready ?? [];
  const setPressed = (next: string[]) => {
    pressedRef.current = next;
    setPressedClaims(next);
  };
  useEffect(() => {
    const released = releaseRejectedClaims(
      pressedRef.current, state.openGoals?.ready ?? []);
    if (released.length !== pressedRef.current.length) setPressed(released);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.openGoals, state.toasts]);
  const employed = state.citizens.filter(
    (c) => c.jobCubeId !== null && c.jobThemeId !== null
  ).length;
  const nowMs = Date.now();
  const playedMsToday = state.kingsCoin.play.dayKey === realDayKey(nowMs)
    ? state.kingsCoin.play.playedMs : 0;
  const goalCards = useMemo(() => openGoalCards(state.openGoals, employed, nowMs, playedMsToday), [state.openGoals, employed, playedMsToday]); // V3.202: no recompute per render/FPS
  const rewardIcon = (kind: OpenGoalRewardKind) =>
    kind === 'diamonds' ? Gem : kind === 'coins' ? Trophy : kind === 'goldPerCitizen' || kind === 'goldFlat' ? Coins : Sparkles;
  const tabCards = goalCards.filter((c) => c.period === tab);
  const tabDone = tabCards.filter((c) => c.claimed).length;
  const TABS: Array<{ id: OpenGoalPeriod; labelAr: string; Icon: typeof CalendarDays }> = [
    { id: 'daily', labelAr: 'يومية', Icon: CalendarDays },
    { id: 'weekly', labelAr: 'أسبوعية', Icon: CalendarRange },
    { id: 'monthly', labelAr: 'شهرية', Icon: Target },
    { id: 'challenge', labelAr: 'تحدي', Icon: Swords },
  ];

  const card = isOpen ? (
    <section className="panel-rise mt-1.5 w-[340px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-176px)] parchment-panel border border-[#C9962E] shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 pt-3 pb-1.5 border-b border-[#E3D3AC] panel-pinned-header">
        <span className="text-xs font-extrabold text-[#2B2118]">
          {playerLevel > mainObjectiveLevel
            ? `المستوى ${playerLevel} — أهداف المستوى ${mainObjectiveLevel}`
            : STRINGS.levelTitles[mainObjectiveLevel]}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#6F5C43] tabular-nums-latin">
            {completedCount} / {currentObjectives.length}
          </span>
          <button
            type="button"
            onClick={onToggle}
            aria-label={STRINGS.modals.close}
            className="relative after:absolute after:-inset-2.5 w-6 h-6 rounded-md hover:bg-[#EFE2C2] text-[#4F3F2B] flex items-center justify-center transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1 px-3 pt-2" role="tablist" aria-label="الأهداف">
        {TABS.map(({ id, labelAr, Icon }) => {
          const cards = goalCards.filter((c) => c.period === id);
          const done = cards.filter((c) => c.claimed).length;
          return (
            <button key={id} type="button" role="tab" aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-[44px] rounded-xl border text-[11px] font-extrabold flex flex-col items-center justify-center gap-0.5 transition-colors ${tab === id ? 'bg-[#14524A] border-[#14524A] text-white' : 'bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118] hover:border-[#C9962E]'}`}>
              <span className="inline-flex items-center gap-1"><Icon className="w-3.5 h-3.5" />{labelAr}</span>
              <span className="tabular-nums-latin opacity-80">{done}/{cards.length}</span>
            </button>
          );
        })}
      </div>
      <div className="flex-1 overflow-y-auto parchment-scroll px-3 py-2">
      <div className="text-[11px] font-bold text-[#6F5C43] pb-1.5">
        {tab === 'daily' && 'أهداف اليوم. ساعة اللعب اختيارية.'}
        {tab === 'weekly' && 'هدف الأسبوع: اجمع موارد حقيقية.'}
        {tab === 'monthly' && 'أهداف الشهر بتتصفّر وتضيع آخر الشهر، ما عدا الاستثمار التراكمي المكتوب على بطاقته. الجائزة من خزينة المملكة.'}
        {tab === 'challenge' && 'تحديات نادرة مخلوطة: فيها شهري بيتصفّر وتراكمي واجتماعي منتظر توثيق، وطبيعة كل هدف مكتوبة على بطاقته. الماس رصيد منحة مسجّل، مش قابل للصرف دلوقتي. تحتها أهداف مستواك وهدفك الشخصي.'}
        <span className="tabular-nums-latin"> · {tabDone}/{tabCards.length}</span>
      </div>
      {(() => {
        const overall = tabCards.length
          ? Math.floor(tabCards.reduce((sum, c) => sum + (c.percent ?? (c.claimed ? 100 : 0)), 0) / tabCards.length)
          : 0;
        return (
          <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-[#2B2118]">
              <span>تقدم مهمات {tab === 'daily' ? 'اليوم' : tab === 'weekly' ? 'الأسبوع' : tab === 'monthly' ? 'الشهر' : 'التحدي'}</span>
              <span className="tabular-nums-latin text-[#14524A]">{overall}%</span>
            </div>
            <div className="h-3 mt-1.5 rounded-full bg-[#E8D9B5] overflow-hidden" role="progressbar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-[#14524A] transition-all duration-500" style={{ width: `${overall}%` }} />
            </div>
          </div>
        );
      })()}
      <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
        <div className="text-[11px] font-extrabold text-[#2B2118]">استلام الجوائز — ضغط وتمويل وصرف</div>
        {claimPressFundingSpendView(
          state.openGoals, state.citizens.length,
          Math.floor(state.gold * 100) + Math.max(0, Math.floor(state.treasurySilver ?? 0)),
          state.kingsCoin.priceSilver,
          state.personalGoal?.readyClaim === true,
          state.objectives.filter((o) => o.completed && o.rewardReady && o.rewardGold > 0).length,
          nowMs,
        ).linesAr.map((line) => (
          <div key={line} className="mt-1 text-[11px] font-bold leading-snug text-[#6F5C43]">{line}</div>
        ))}
      </div>
      {tab === 'daily' && (
        <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
          <div className="text-[11px] font-extrabold text-[#2B2118]">الدخول والساعة — يوم واستلام</div>
          {loginDayHourView(state.openGoals, playedMsToday, nowMs).linesAr.map((line) => (
            <div key={line} className="mt-1 text-[11px] font-bold leading-snug text-[#6F5C43]">{line}</div>
          ))}
        </div>
      )}
      {tab === 'challenge' && (
        <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
          <div className="text-[11px] font-extrabold text-[#2B2118]">الدعوة — كود وتحقق وجائزة</div>
          {inviteCodeVerificationRewardView({
            goals: state.openGoals, nowMs,
            ownPlayerId, signedIn: !!signedIn,
            citizens: state.citizens.length,
            treasurySilverTotal: Math.floor(state.gold * 100) + Math.max(0, Math.floor(state.treasurySilver ?? 0)),
            palaceGold: state.palaceOfPeople.gold,
            coinPriceSilver: state.kingsCoin.priceSilver,
          }).linesAr.map((line) => (
            <div key={line} className="mt-1 text-[11px] font-bold leading-snug text-[#6F5C43]">{line}</div>
          ))}
        </div>
      )}
      {tab === 'monthly' && (
        <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
          <div className="text-[11px] font-extrabold text-[#2B2118]">الجوائز الشهرية — شرط وتقدم واستلام</div>
          {monthlyRewardsView(state.openGoals, employed, nowMs).linesAr.map((line) => (
            <div key={line} className="mt-1 text-[11px] font-bold leading-snug text-[#6F5C43]">{line}</div>
          ))}
        </div>
      )}
      <ul className="space-y-1.5 pb-2">
        {tabCards.map((c) => (
          <li key={c.id} className={`rounded-2xl border px-3 py-2.5 shadow-sm ${c.claimed ? 'bg-[#E9F3E4] border-[#A9D69A]' : 'bg-[#FDF8EC] border-[#E8D9B5]'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5 min-w-0">
                {c.claimed
                  ? <CheckCircle2 className="w-5 h-5 text-[#3E9B4F] shrink-0 mt-0.5" />
                  : <Circle className="w-5 h-5 text-[#B89F72] shrink-0 mt-0.5" />}
                <div className="min-w-0">
                  <div className={`text-[13px] font-extrabold leading-snug text-[#2B2118] ${c.claimed ? 'line-through opacity-80' : ''}`}>
                    {c.labelAr}{c.optional && <span className="text-[#8A5F12]"> — اختياري</span>}
                  </div>
                  <div className={`text-[11px] font-bold ${c.claimed ? 'text-[#285E33]' : 'text-[#6F5C43]'}`}>{c.statusAr}</div>
                  <div className="text-[11px] font-bold text-[#8A5F12]">{c.natureAr}</div>
                </div>
              </div>
              {c.percent !== null && (
                <span className={`text-sm font-black tabular-nums-latin shrink-0 ${c.claimed ? 'text-[#285E33]' : 'text-[#14524A]'}`}>{c.percent}%</span>
              )}
            </div>
            {/* Full-width progress bar for every mission (احمد) */}
            <div className="mt-2">
              {c.requirements.length > 0 ? c.requirements.map((r) => (
                <div key={r.labelAr} className="mt-1.5 first:mt-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#6F5C43]">
                    <span>{r.labelAr}</span>
                    <span className="tabular-nums-latin text-[#14524A]">
                      {r.progress.toLocaleString('en-US')}/{r.target.toLocaleString('en-US')}
                      {r.remaining > 0 ? ` · باقي ${r.remaining.toLocaleString('en-US')}` : ' · اكتمل ✓'}
                    </span>
                  </div>
                  <div className="h-3 mt-1 rounded-full bg-[#E8D9B5] overflow-hidden" role="progressbar"
                    aria-label={r.labelAr} aria-valuenow={r.percent} aria-valuemin={0} aria-valuemax={100}>
                    <div className={`h-full rounded-full transition-all duration-500 ${c.claimed || r.percent >= 100 ? 'bg-[#3E9B4F]' : 'bg-gradient-to-l from-[#C9962E] to-[#14524A]'}`}
                      style={{ width: `${r.percent}%` }} />
                  </div>
                </div>
              )) : (
                <div className="h-3 rounded-full bg-[#E8D9B5] overflow-hidden" role="progressbar" aria-valuenow={0} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full w-0 bg-[#C9962E]" />
                </div>
              )}
            </div>
            {/* Reward UI: one chip per real reward part */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex items-center gap-1 text-[11px] font-black ${c.claimed ? 'text-[#285E33]' : 'text-[#8A5F12]'}`}>
                <Gift className="w-3.5 h-3.5" />{c.claimed ? 'الجائزة وصلت' : c.ready ? 'الجائزة جاهزة — استلمها بنفسك' : 'الجائزة عند الإكمال'}
              </span>
              {c.rewards.map((r) => {
                const Icon = rewardIcon(r.kind);
                return (
                  <span key={r.kind} className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-extrabold ${c.claimed ? 'bg-white/60 border-[#A9D69A] text-[#285E33]' : 'bg-[#FFF3D6] border-[#E3C878] text-[#7A5410]'}`}>
                    <Icon className="w-3.5 h-3.5" />{r.labelAr}
                  </span>
                );
              })}
            </div>
            {c.ready && c.claimIds.map((claimId) => {
              const costSilver = openGoalRewardCostSilver(
                { coins: c.rewards.find((r) => r.kind === 'coins')?.amount ?? 0,
                  goldPerCitizen: c.rewards.find((r) => r.kind === 'goldPerCitizen')?.amount ?? 0,
                  silverPerCitizen: c.rewards.find((r) => r.kind === 'silverPerCitizen')?.amount ?? 0,
                  goldFlat: c.rewards.find((r) => r.kind === 'goldFlat')?.amount ?? 0 },
                state.citizens.length, state.kingsCoin.priceSilver);
              const treasurySilver = Math.floor(state.gold * 100) + Math.max(0, Math.floor(state.treasurySilver ?? 0));
              const flatGold = c.rewards.find((r) => r.kind === 'goldFlat')?.amount ?? 0;
              const palaceShort = flatGold > Math.max(0, Math.floor(state.palaceOfPeople.gold));
              const uncovered = costSilver > treasurySilver || palaceShort;
              // Net treasury change: treasury cost minus the palace
              // flat-gold grant landing in it (V3.355) — the same
              // net the ledger records.
              const netCostSilver = costSilver - flatGold * 100;
              const pressed = pressedClaims.includes(claimId);
              return (
                <div key={claimId} className="mt-2">
                  <button type="button" disabled={pressed}
                    onClick={() => {
                      const attempt = pressClaimId(pressedRef.current, claimId);
                      if (!attempt.accepted) return;
                      setPressed(attempt.pressed);
                      onClaimGoalReward?.(claimId);
                      window.setTimeout(() => {
                        const released = releaseStaleClaim(
                          pressedRef.current, readyRef.current, claimId);
                        if (released.length !== pressedRef.current.length) {
                          setPressed(released);
                        }
                      }, 1200);
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[#14524A] hover:bg-[#0F423C] disabled:opacity-60 text-white text-sm font-black shadow transition-colors">
                    {pressed ? 'جاري الاستلام…' : 'استلم الجائزة'}
                  </button>
                  {flatGold > 0 && (
                    <div className="mt-1 text-[11px] font-bold text-[#6F5C43]">
                      قصر الشعب هيمنح الخزينة {flatGold} ذهب، والخزينة بتمول باقي الجائزة {goalRewardCostAr(costSilver)}.
                    </div>
                  )}
                  {netCostSilver > 0 && (
                    <div className="mt-1 text-[11px] font-bold text-[#6F5C43]">
                      الاستلام هيخصم من الخزينة {goalRewardCostAr(netCostSilver)} صافي لتمويل الجائزة، وهيتسجل في دفتر الذهب.
                    </div>
                  )}
                  {netCostSilver < 0 && (
                    <div className="mt-1 text-[11px] font-bold text-[#6F5C43]">
                      صافي الخزينة هيزيد {goalRewardCostAr(-netCostSilver)} بعد منحة القصر وتمويل باقي الجائزة.
                    </div>
                  )}
                  {uncovered && (
                    <div className="mt-1 text-[11px] font-bold text-[#8A5F12]">
                      {palaceShort && costSilver <= treasurySilver
                        ? 'قصر الشعب مش مكفي منحة الذهب دلوقتي — الجائزة لسه قابلة للاستلام، اضغط تاني لما القصر يكفي.'
                        : 'الخزينة مش مكفية دلوقتي — الجائزة لسه قابلة للاستلام، اضغط تاني لما الخزينة تكفي.'}
                    </div>
                  )}
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      {tab === 'challenge' && (<>
      <div className="text-xs font-extrabold text-[#2B2118] pb-1.5">أهداف المستوى</div>
      <ul className="space-y-1.5">
        {currentObjectives.map((obj) => {
          const label = nameOrFallbackAr(STRINGS.objectives.items[obj.id], 'objective');
          const display = objectiveDisplay(state, obj);
          const locked = display.status === 'locked';

          return (
            <li key={obj.id}>
              <button
                type="button"
                onClick={() => onSelectObjective(obj.id)}
                className={`w-full text-right flex items-start justify-between gap-2 text-xs py-2 px-2.5 rounded-xl border transition-colors ${
                  obj.completed
                    ? 'bg-[#E9F3E4] border-[#C6DFBC] text-[#285E33] hover:bg-[#DFEDD8]'
                    : locked
                      ? 'bg-[#F1EAD8] border-[#E0D2AE] text-[#6F5C43] hover:border-[#C9962E]'
                      : 'bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118] hover:border-[#C9962E] hover:bg-[#F7EBD0]'
                }`}
              >
                <div className="flex items-start gap-1.5 min-w-0 flex-1">
                  {obj.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#3E9B4F] shrink-0 mt-0.5" />
                  ) : locked ? (
                    <Lock className="w-4 h-4 text-[#A68B5B] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#B89F72] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`font-bold leading-snug ${
                        obj.completed ? 'line-through opacity-80' : ''
                      }`}
                    >
                      {label}
                      <span className="font-extrabold text-[#8A5F12]"> — {display.statusAr}</span>
                    </div>
                    {display.progressText && (
                      <>
                        <div className="text-[11px] text-[#6F5C43] tabular-nums-latin mt-0.5">
                          {display.progressText} · {Math.floor(display.progressFraction * 100)}%
                        </div>
                        <div className="h-3 mt-1 rounded-full bg-[#E8D9B5] overflow-hidden" role="progressbar" aria-valuenow={Math.floor(display.progressFraction * 100)} aria-valuemin={0} aria-valuemax={100}>
                          <div
                            className={`h-full rounded-full ${locked ? 'bg-[#C9B586]' : 'bg-[#3E9B4F]'}`}
                            style={{ width: `${display.progressFraction * 100}%` }}
                          />
                        </div>
                      </>
                    )}
                    {display.prerequisiteAr && (
                      <div className="text-[11px] text-[#8A5F12] leading-snug mt-0.5">
                        {display.prerequisiteAr}
                      </div>
                    )}
                  </div>
                </div>

                {obj.rewardGold > 0 && (
                  <div className="flex items-center gap-0.5 text-[11px] font-extrabold text-[#8A5F12] shrink-0 mt-0.5">
                    <Coins className="w-3 h-3 text-[#C9962E]" />
                    <span className="tabular-nums-latin">
                      +{obj.rewardGold}
                    </span>
                  </div>
                )}
              </button>
              {obj.rewardReady && (
                <>
                  <button type="button" onClick={() => onClaimObjective?.(obj.id)}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#14524A] hover:bg-[#0F423C] text-white text-sm font-black shadow transition-colors">
                    استلم الجائزة
                  </button>
                  {state.palaceOfPeople.gold < obj.rewardGold && (
                    <div className="mt-1 text-[11px] font-bold text-[#8A5F12] leading-snug">
                      قصر الشعب مش مكفي الجائزة دلوقتي — الجائزة لسه قابلة للاستلام
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      </>)}

      {tab === 'challenge' && (
        <div className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2">
          <div className="text-[11px] font-extrabold text-[#2B2118]">المستوى — خبرة وهدف وفتح</div>
          {levelXpUnlockView(state).linesAr.map((line) => (
            <div key={line} className="mt-1 text-[11px] font-bold leading-snug text-[#6F5C43]">{line}</div>
          ))}
        </div>
      )}
      {tab === 'challenge' && (() => {
        const pg = state.personalGoal;
        const effLevel = playerLevelFromState(state);
        const choices = personalGoalChoices(state);
        return (
          <div className="pt-2 mt-1.5 border-t border-[#E3D3AC]">
            <div className="text-xs font-extrabold text-[#2B2118]">
              مستواك {effLevel} — هدفك الشخصي
            </div>
            <div className="text-[11px] text-[#6F5C43] pb-1.5">
              اختر هدفًا يناسبك. لما يكمل اضغط «استلم الجائزة» عشان توصلك الخبرة، ولعبك الحر مفتوح دائمًا.
            </div>
            <div className="mb-1.5">
              <div className="text-[11px] font-bold text-[#6F5C43] tabular-nums-latin">
                خبرتك: {pg?.xp ?? 0} / {xpForLevel(effLevel)}
              </div>
              <div className="h-3 mt-1 rounded-full bg-[#E8D9B5] overflow-hidden" role="progressbar"
                aria-valuenow={Math.min(100, Math.floor(((pg?.xp ?? 0) / xpForLevel(effLevel)) * 100))}
                aria-valuemin={0} aria-valuemax={100} aria-label="خبرتك">
                <div className="h-full rounded-full bg-[#C9962E] transition-all duration-500"
                  style={{ width: `${Math.min(100, ((pg?.xp ?? 0) / xpForLevel(effLevel)) * 100)}%` }} />
              </div>
            </div>
            {pg?.chosen && (
              <div className="text-xs font-bold text-[#14524A] bg-[#E9F3E4] border border-[#C6DFBC] rounded-xl px-2.5 py-2 mb-1.5">
                {pg.chosen.labelAr}
                <div className="text-[11px] text-[#6F5C43] tabular-nums-latin">
                  {Math.min(personalGoalMetric(state, pg.chosen.category), pg.chosen.target)} / {pg.chosen.target}
                  {' · '}{Math.min(100, Math.floor((personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100))}%
                </div>
                <div className="h-3 mt-1.5 rounded-full bg-[#C6DFBC] overflow-hidden" role="progressbar"
                  aria-valuenow={Math.min(100, Math.floor((personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100))}
                  aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-[#3E9B4F] transition-all duration-500"
                    style={{ width: `${Math.min(100, (personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100)}%` }} />
                </div>
                {pg.readyClaim && (
                  <button type="button" onClick={() => onClaimPersonalGoal?.()}
                    className="mt-2 w-full min-h-[44px] rounded-xl bg-[#14524A] hover:bg-[#0F423C] text-white text-sm font-black shadow transition-colors">
                    استلم الجائزة
                  </button>
                )}
              </div>
            )}
            <ul className="space-y-1.5">
              {choices.map((c) => (
                <li key={c.category}>
                  <button
                    type="button"
                    onClick={() => onChoosePersonalGoal?.(c.category)}
                    className="w-full text-right text-xs py-2 px-2.5 rounded-xl border bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118] hover:border-[#C9962E] hover:bg-[#F7EBD0]"
                  >
                    <div className="font-bold leading-snug">{c.labelAr} <span className="text-[#C9962E]">+{c.xp ?? 0} خبرة</span></div>
                    <div className="text-[11px] text-[#6F5C43] leading-snug">{c.reasonAr}</div>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onDeferPersonalGoal?.()}
              className="mt-1.5 w-full text-xs font-bold py-2 rounded-xl border border-[#E8D9B5] text-[#6F5C43]"
            >
              أجّل الهدف والعب بحرية
            </button>
          </div>
        );
      })()}

      {tab === 'challenge' && state.chronicle && state.chronicle.length > 0 && (
        <div className="pt-1.5 border-t border-[#E3D3AC]">
          <div className="text-xs font-extrabold text-[#2B2118] pb-1.5">
            سجل الإنجازات
          </div>
          <ul className="space-y-1">
            {[...state.chronicle].reverse().map((entry) => (
              <li
                key={entry.id}
                className="flex items-start justify-between gap-2 text-[11px] py-1.5 px-2.5 rounded-lg bg-[#FDF8EC] border border-[#E8D9B5] text-[#2B2118]"
              >
                <span className="font-bold leading-snug">{entry.labelAr}</span>
                <span className="text-[#6F5C43] tabular-nums-latin shrink-0">
                  يوم {entry.day}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
    </section>
  ) : null;

  if (embedded) {
    return card;
  }

  return (
    <div className="absolute top-3 left-3 z-20 flex flex-col items-start max-w-[calc(100%-24px)]">
      <ObjectivesChip state={state} isOpen={isOpen} onToggle={onToggle} />
      {card}
    </div>
  );
}
