import { CalendarDays, CalendarRange, CheckCircle2, ChevronDown, Circle, Coins, Gem, Gift, Lock, Sparkles, Swords, Target, Trophy, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { pressClaimId, releaseRejectedClaims, releaseStaleClaim } from '../game/claimRetry';
import { claimAllBreakdownAr, claimAllReadyCount, goalCardMatchesFilter, objectiveMatchesGoalFilter, openGoalCards, personalGoalMatchesGoalFilter, readyClaimIdsFromCards, type GoalCardFilter, type OpenGoalPeriod, type OpenGoalRewardKind } from '../game/openGoals';
import { countWorkingCitizens } from '../game/workerCounts';
import { goalsCountAr, goalsObjectCountAr, pointsCountAr } from '../game/countNounAr';
import { realDayKey } from '../game/kingsCoin';
import { objectiveDisplay } from '../game/objectiveDisplay';
import { STRINGS, nameOrFallbackAr } from '../game/strings';
import type { GameState } from '../game/types';
import { levelXpUnlockView, mainObjectiveLevelFromState, personalGoalChoices, personalGoalMetric, personalGoalProgressAr, playerLevelFromState, xpForLevel } from '../game/personalGoals';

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
  /** V3.883: search press asks for a goals tab by its face name;
   *  nonce makes a repeat press on the same tab land again. */
  openTabRequest?: { tab: OpenGoalPeriod; nonce: number } | null;
  /** V3.2097: tutorial real act inside this panel —
   *  a filter switch (new id + previous id) or a real
   *  claim press; App latches objectives-used. */
  onTutorialObjectivesUse?: (act: string,
    fromFilter?: string) => void;
  /** V3.2102: tutorial «مستوى المملكة» real act —
   *  unfolding «تفاصيل المستوى» reports on open only;
   *  App latches level-used. */
  onTutorialLevelUse?: (act: string) => void;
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
  const dailyCards = openGoalCards(state.openGoals, countWorkingCitizens(state.cubes, state.citizens, state.totalMonths), Date.now(), 0).filter((c) => c.period === 'daily');
  const dailyDone = dailyCards.filter((c) => c.claimed).length;
  return (
    <button type="button" onClick={onToggle} aria-label="أهداف اليوم" aria-expanded={isOpen} aria-controls="goals-panel" data-ui="goals-chip" data-tutorial-target="panel:goals-claim" className="game-chip relative flex min-h-11 items-center gap-1.5 px-3.5 py-2 bg-[#FBF3DF] hover:bg-[#F3E4BE] text-[#2B2118] text-sm font-black whitespace-nowrap">
      <Target className="w-3.5 h-3.5 text-[#14524A] shrink-0" /><span>أهداف اليوم</span><span className="tabular-nums-latin text-[#14524A]">مستلم {goalsCountAr(dailyDone)} من {goalsObjectCountAr(dailyCards.length)}</span>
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
  openTabRequest,
  onTutorialObjectivesUse,
  onTutorialLevelUse,
}: ObjectivesProps) {
  const playerLevel = playerLevelFromState(state);
  const kingdomLevel = Math.max(1, Math.floor(state.level) || 1);
  const xpLevel = Math.max(1, Math.floor(state.personalGoal?.level ?? 1) || 1);
  const mainObjectiveLevel = mainObjectiveLevelFromState(state);
  const currentObjectives = state.objectives.filter(
    (obj) => obj.level === mainObjectiveLevel
  );
  const completedCount = currentObjectives.filter((o) => o.completed).length;
  // V3.194 (احمد): daily/weekly/monthly goals + challenge missions
  // as real cards with tabs — phone-first, 44px targets.
  const [tab, setTab] = useState<OpenGoalPeriod>('daily');
  const [goalFilter, setGoalFilter] = useState<GoalCardFilter>('all');
  // V3.883: a search result for a goals tab opens the panel on
  // that tab, not wherever the player last left it.
  useEffect(() => {
    if (openTabRequest) { setTab(openTabRequest.tab); setGoalFilter('all'); }
  }, [openTabRequest]);
  // V3.2422: one scroll body serves tabs/filter/list and stays
  // mounted while the panel is open, so an outside landing (level
  // badge / search goals-*) inherited the deep scrollTop and the
  // landed tab opened mid-list with its tabs/filter/head scrolled
  // away. Reset to the top before paint on every tab change — and
  // on a repeat outside press (nonce) landing on the already-open
  // tab, where `tab` itself never changes. The goal filter is not
  // a dep: filtering must not yank the player's position.
  const goalsScrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (goalsScrollRef.current)
      goalsScrollRef.current.scrollTop = 0;
  }, [tab, openTabRequest?.nonce]);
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
  const employed = countWorkingCitizens(state.cubes, state.citizens, state.totalMonths); // V3.611
  const nowMs = Date.now();
  const playedMsToday = state.kingsCoin.play.dayKey === realDayKey(nowMs)
    ? state.kingsCoin.play.playedMs : 0;
  const goalCards = useMemo(() => openGoalCards(state.openGoals, employed, nowMs, playedMsToday), [state.openGoals, employed, playedMsToday]); // V3.202: no recompute per render/FPS
  const rewardIcon = (kind: OpenGoalRewardKind) =>
    kind === 'diamonds' ? Gem : kind === 'coins' ? Trophy : kind === 'goldPerCitizen' || kind === 'goldFlat' ? Coins : Sparkles;
  const tabCards = goalCards.filter((c) => c.period === tab);
  const tabDone = tabCards.filter((c) => c.claimed).length;
  // V3.1244 (احمد): one filter gathers done / pending / ready-to-claim,
  // and one press collects every ready reward — press only, never auto.
  // V3.1264: «مكتمل» = ready or claimed (ready is finished, only the
  // press is missing); counting claimed only showed done=0 beside
  // 6 waiting claims. Filter counts are this tab only.
  const visibleTabCards = tabCards.filter((c) => goalCardMatchesFilter(c, goalFilter));
  // V3.2787: the level section obeys the same filter; it
  // used to render every objective under every filter.
  const visibleObjectives = currentObjectives.filter(
    (o) => objectiveMatchesGoalFilter(o, goalFilter));
  // V3.1260 (owner screenshot): the collect button gathered only the
  // OPEN tab, so ready rewards elsewhere stayed unclaimed. One press
  // collects every ready reward across all periods, objectives and
  // the personal goal — press only, never auto, grant not treasury.
  // V3.1264: that wider scope is why the button can read 11 while
  // this tab's «محتاج استلام» reads 6 — the label now says so.
  const readyClaimIds = readyClaimIdsFromCards(goalCards)
    .filter((id) => !pressedClaims.includes(id));
  const readyObjectiveIds = state.objectives.filter((o) => o.rewardReady).map((o) => o.id);
  const pressedReady = pressedClaims.filter((id) =>
    readyClaimIdsFromCards(goalCards).includes(id)).length;
  const readyCount = claimAllReadyCount(goalCards, readyObjectiveIds.length,
    !!state.personalGoal?.readyClaim) - pressedReady;
  const collectAllReady = () => {
    onTutorialObjectivesUse?.('claim');
    for (const claimId of readyClaimIds) {
      const attempt = pressClaimId(pressedRef.current, claimId);
      if (!attempt.accepted) continue;
      setPressed(attempt.pressed);
      onClaimGoalReward?.(claimId);
    }
    for (const id of readyObjectiveIds) onClaimObjective?.(id);
    if (state.personalGoal?.readyClaim) onClaimPersonalGoal?.();
  };
  const TABS: Array<{ id: OpenGoalPeriod; labelAr: string; Icon: typeof CalendarDays }> = [
    { id: 'daily', labelAr: 'يومية', Icon: CalendarDays },
    { id: 'weekly', labelAr: 'أسبوعية', Icon: CalendarRange },
    { id: 'monthly', labelAr: 'شهرية', Icon: Target },
    { id: 'challenge', labelAr: 'تحدي', Icon: Swords },
  ];

  const card = isOpen ? (
    // V3.1258 (Instinct live 390x844): on phone portrait the panel
    // used to open right under the chip row (~y158), exactly where
    // the fixed time/menu bar sits (top 158, 44px, z-40), so the bar
    // covered this header and clipped «مكتمل 3 / 4». Anchor the
    // panel top below the bar (158+44+8 gap = 210) instead of
    // raising z, which would bury the clock/menu.
    <section id="goals-panel" data-ui="goals-panel" className="panel-rise game-panel mt-1.5 w-[340px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-176px)] max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)] max-sm:portrait:fixed max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)] max-sm:portrait:left-3 max-sm:portrait:mt-0 max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 pt-3 pb-1.5 border-b border-[#E3D3AC] panel-pinned-header">
        <span className="text-xs font-extrabold text-[#2B2118]">
          {playerLevel > mainObjectiveLevel
            ? `مملكة ${kingdomLevel} · خبرة ${xpLevel} — أهداف المستوى ${mainObjectiveLevel}`
            : STRINGS.levelTitles[mainObjectiveLevel]}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
            مكتمل {goalsCountAr(completedCount)} من {goalsObjectCountAr(currentObjectives.length)}
          </span>
          <button
            type="button"
            onClick={onToggle}
            aria-label={STRINGS.modals.close}
            className="w-11 h-11 rounded-full hover:bg-[#EFE2C2] text-[#4F3F2B] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* V3.2329: everything under the pinned header
          scrolls together. Tabs/filter/collect-all used
          to sit outside the scroll body, so at landscape
          height their fixed stack clipped the claim
          detail and list top with no scroll reaching it. */}
      <div ref={goalsScrollRef} className="flex-1 min-h-0 overflow-y-auto parchment-scroll">
      <div className="grid grid-cols-4 gap-1 px-3 pt-2" role="tablist" aria-label="الأهداف">
        {TABS.map(({ id, labelAr, Icon }) => {
          const cards = goalCards.filter((c) => c.period === id);
          const done = cards.filter((c) => c.claimed).length;
          return (
            <button key={id} type="button" role="tab" aria-selected={tab === id}
              onClick={() => { setTab(id); setGoalFilter('all'); }}
              className={`min-h-[44px] rounded-xl border text-xs font-extrabold flex flex-col items-center justify-center gap-0.5 transition-colors ${tab === id ? 'bg-[#14524A] border-[#14524A] text-white' : 'bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118] hover:border-[#C9962E]'}`}>
              <span className="inline-flex items-center gap-1"><Icon className="w-3.5 h-3.5" />{labelAr}</span>
              <span className="tabular-nums-latin opacity-80 text-center leading-tight">مستلم {goalsCountAr(done)} من {goalsObjectCountAr(cards.length)}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 px-3 pt-2" role="group" aria-label="فلتر الأهداف">
        {([
          { id: 'all', labelAr: 'الكل' },
          { id: 'done', labelAr: 'مكتمل' },
          { id: 'pending', labelAr: 'اللي لسه' },
          { id: 'ready', labelAr: 'محتاج استلام' },
        ] as const).map((f) => (
          <button key={f.id} type="button" aria-pressed={goalFilter === f.id}
            aria-label={`بدّل فلتر ${f.labelAr}`} data-tutorial-target="panel:goals-claim:use"
            onClick={() => {
              onTutorialObjectivesUse?.(f.id, goalFilter);
              setGoalFilter(f.id);
            }}
            className={`min-h-11 flex-1 rounded-2xl border px-1 py-1 text-xs font-extrabold flex items-center justify-center transition-colors ${goalFilter === f.id ? 'bg-[#C9962E] border-[#C9962E] text-[#2B2118]' : 'bg-[#FDF8EC] border-[#E8D9B5] text-[#6F5C43]'}`}>
            <span className="whitespace-nowrap">{f.labelAr}</span>
          </button>
        ))}
      </div>
      {/* V3.2426: search «تفاصيل الاستلام» promises «يفتح
          القسم», so the collect-all section is always present:
          at zero ready it states itself empty in the same slot
          instead of vanishing (arrival-camp V3.2424 family). */}
      <div className="px-3 pt-2">
        {readyCount > 0 ? (
          <>
            <button type="button" onClick={collectAllReady}
              className="w-full min-h-11 rounded-xl bg-[#14524A] hover:bg-[#0F423C] text-white text-sm font-black shadow transition-colors">
              استلم كل الجاهز في كل الأهداف ({goalsCountAr(readyCount)})
            </button>
            <div className="pt-1 text-center text-xs font-bold text-[#6F5C43] tabular-nums-latin whitespace-pre-line">
              {claimAllBreakdownAr(goalCards, readyObjectiveIds.length, !!state.personalGoal?.readyClaim)}
            </div>
          </>
        ) : (
          <div aria-live="polite" className="w-full min-h-11 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-3 text-center text-xs font-extrabold text-[#6F5C43] flex items-center justify-center">
            مفيش جوائز جاهزة للاستلام دلوقتي
          </div>
        )}
      </div>
      <div className="px-3 py-2">
      <div className="text-xs font-bold text-[#6F5C43] pb-1.5">الجوائز منحة، تستلمها بضغطك بس.<span className="tabular-nums-latin"> · مستلم {goalsCountAr(tabDone)} من {goalsObjectCountAr(tabCards.length)}</span></div>
      <ul className="space-y-1.5 pb-2">
        {visibleTabCards.length === 0 && (<li aria-live="polite" className="rounded-2xl border border-[#E8D9B5] bg-[#FDF8EC] px-3 py-3 text-center text-xs font-extrabold text-[#6F5C43]">مفيش أهداف هنا دلوقتي</li>)}
        {visibleTabCards.map((c) => (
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
                  <div className={`text-xs font-bold whitespace-pre-line ${c.claimed ? 'text-[#285E33]' : 'text-[#6F5C43]'}`}>{c.statusAr}</div>
                  <div className="text-xs font-bold text-[#8A5F12]">{c.natureAr}</div>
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
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#6F5C43]">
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
              <span className={`inline-flex items-center gap-1 text-xs font-black ${c.claimed ? 'text-[#285E33]' : 'text-[#8A5F12]'}`}>
                <Gift className="w-3.5 h-3.5" />{c.claimed ? 'الجائزة وصلت' : c.ready ? 'الجائزة جاهزة — استلمها بنفسك' : 'بعد الإكمال تستلمها بنفسك'}
              </span>
              {c.rewards.map((r) => {
                const Icon = rewardIcon(r.kind);
                return (
                  <span key={r.kind} className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-extrabold ${c.claimed ? 'bg-white/60 border-[#A9D69A] text-[#285E33]' : 'bg-[#FFF3D6] border-[#E3C878] text-[#7A5410]'}`}>
                    <Icon className="w-3.5 h-3.5" />{r.labelAr}
                  </span>
                );
              })}
            </div>
            {c.ready && c.claimIds.map((claimId) => {
              const pressed = pressedClaims.includes(claimId);
              return (
                <div key={claimId} className="mt-2">
                  <button type="button" disabled={pressed}
                    onClick={() => {
                      const attempt = pressClaimId(pressedRef.current, claimId);
                      if (!attempt.accepted) return;
                      setPressed(attempt.pressed);
                      onTutorialObjectivesUse?.('claim');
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
                  <div className="mt-1 text-xs font-bold text-[#6F5C43]">منحة من اللعبة للمواطنين — من غير خصم من الخزينة.</div>
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      {tab === 'challenge' && (<>
      <div className="text-xs font-extrabold text-[#2B2118] pb-1.5">أهداف المستوى</div>
      <ul className="space-y-1.5">
        {visibleObjectives.length === 0 && (<li aria-live="polite" className="rounded-2xl border border-[#E8D9B5] bg-[#FDF8EC] px-3 py-3 text-center text-xs font-extrabold text-[#6F5C43]">مفيش أهداف مستوى هنا دلوقتي</li>)}
        {visibleObjectives.map((obj) => {
          const label = nameOrFallbackAr(STRINGS.objectives.items[obj.id], 'objective');
          const display = objectiveDisplay(state, obj);
          const locked = display.status === 'locked';

          return (
            <li key={obj.id}>
              <button
                type="button"
                onClick={() => onSelectObjective(obj.id)}
                className={`w-full min-h-11 text-right flex items-start justify-between gap-2 text-xs py-2 px-2.5 rounded-xl border transition-colors ${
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
                        <div className="text-xs text-[#6F5C43] tabular-nums-latin mt-0.5">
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
                      <div className="text-xs text-[#8A5F12] leading-snug mt-0.5">
                        {display.prerequisiteAr}
                      </div>
                    )}
                  </div>
                </div>

                {obj.rewardGold > 0 && (
                  <div className="flex items-center gap-0.5 text-xs font-extrabold text-[#8A5F12] shrink-0 mt-0.5">
                    <Coins className="w-3 h-3 text-[#C9962E]" />
                    <span className="tabular-nums-latin">
                      +{obj.rewardGold}
                    </span>
                  </div>
                )}
              </button>
              {obj.rewardReady && (
                <>
                  <button type="button" onClick={() => {
                      onTutorialObjectivesUse?.('claim');
                      onClaimObjective?.(obj.id);
                    }}
                    className="mt-1 w-full min-h-[44px] rounded-xl bg-[#14524A] hover:bg-[#0F423C] text-white text-sm font-black shadow transition-colors">
                    استلم الجائزة
                  </button>
                  {state.palaceOfPeople.gold < obj.rewardGold && (
                    <div className="mt-1 text-xs font-bold text-[#8A5F12] leading-snug">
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
        <details className="mb-2 rounded-xl border border-[#E8D9B5] bg-[#FDF8EC] px-2.5 py-2"
          onToggle={(e) => {
            // V3.2102: unfolding the level details is
            // the tutorial act; folding back never is.
            if (e.currentTarget.open)
              onTutorialLevelUse?.('level-details');
          }}>
          <summary data-tutorial-target="panel:level-details" aria-label="اضغط تفاصيل المستوى" className="flex min-h-11 cursor-pointer items-center text-xs font-extrabold text-[#8A5F12]">تفاصيل المستوى</summary>
          {levelXpUnlockView(state).linesAr.map((line) => (
            <div key={line} className="mt-1 text-xs font-bold leading-snug text-[#6F5C43] whitespace-pre-line">{line}</div>
          ))}
        </details>
      )}
      {tab === 'challenge' && (() => {
        const pg = state.personalGoal;
        const effLevel = playerLevelFromState(state);
        const choices = personalGoalChoices(state);
        // V3.2788: one filter, every goal section — the
        // personal goal no longer renders under filters
        // it does not match; the empty slot says so plainly.
        if (!personalGoalMatchesGoalFilter(pg, goalFilter)) {
          return (
            <div aria-live="polite" className="mt-1.5 rounded-2xl border border-[#E8D9B5] bg-[#FDF8EC] px-3 py-3 text-center text-xs font-extrabold text-[#6F5C43]">مفيش هدف شخصي هنا دلوقتي</div>
          );
        }
        return (
          <div className="pt-2 mt-1.5 border-t border-[#E3D3AC]">
            <div className="text-xs font-extrabold text-[#2B2118]">
              مستوى الخبرة {xpLevel} — هدفك الشخصي
            </div>
            <div className="text-xs text-[#6F5C43] pb-1.5">
              اختر هدفك، أكمله، اضغط «استلم الجائزة» للخبرة.
            </div>
            <div className="mb-1.5">
              <div className="text-xs font-bold text-[#6F5C43] tabular-nums-latin">
                خبرتك: {pointsCountAr(pg?.xp ?? 0)} من {pointsCountAr(xpForLevel(effLevel))}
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
                <div className="text-xs text-[#6F5C43] tabular-nums-latin">
                  {personalGoalProgressAr(pg.chosen.category, Math.min(personalGoalMetric(state, pg.chosen.category), pg.chosen.target), pg.chosen.target)}
                  {' · '}{Math.min(100, Math.floor((personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100))}%
                </div>
                <div className="h-3 mt-1.5 rounded-full bg-[#C6DFBC] overflow-hidden" role="progressbar"
                  aria-valuenow={Math.min(100, Math.floor((personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100))}
                  aria-valuemin={0} aria-valuemax={100} aria-label="تقدم هدفك الشخصي">
                  <div className="h-full rounded-full bg-[#3E9B4F] transition-all duration-500"
                    style={{ width: `${Math.min(100, (personalGoalMetric(state, pg.chosen.category) / Math.max(1, pg.chosen.target)) * 100)}%` }} />
                </div>
                {pg.readyClaim && (
                  <button type="button" onClick={() => {
                      onTutorialObjectivesUse?.('claim');
                      onClaimPersonalGoal?.();
                    }}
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
                    className="w-full min-h-11 text-right text-xs py-2 px-2.5 rounded-xl border bg-[#FDF8EC] border-[#E8D9B5] text-[#2B2118] hover:border-[#C9962E] hover:bg-[#F7EBD0]"
                  >
                    <div className="font-bold leading-snug">{c.labelAr} <span className="text-[#C9962E]">+{c.xp ?? 0} خبرة</span></div>
                    <div className="text-xs text-[#6F5C43] leading-snug whitespace-pre-line">{c.reasonAr}</div>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onDeferPersonalGoal?.()}
              className="mt-1.5 w-full min-h-11 text-xs font-bold py-2 rounded-xl border border-[#E8D9B5] text-[#6F5C43]"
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
                className="flex items-start justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-[#FDF8EC] border border-[#E8D9B5] text-[#2B2118]"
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
