import { CheckCircle2, ChevronDown, Circle, Coins, Lock, Target, X } from 'lucide-react';
import { objectiveDisplay } from '../game/objectiveDisplay';
import { STRINGS, nameOrFallbackAr } from '../game/strings';
import type { GameState } from '../game/types';
import { personalGoalChoices, personalGoalMetric } from '../game/personalGoals';

interface ObjectivesProps {
  state: GameState;
  isOpen: boolean;
  onToggle: () => void;
  onSelectObjective: (objectiveId: string) => void;
  onChoosePersonalGoal?: (category: string) => void;
  onDeferPersonalGoal?: () => void;
  embedded?: boolean;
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
  const currentObjectives = state.objectives.filter(
    (obj) => obj.level === state.level
  );
  const completedCount = currentObjectives.filter((o) => o.completed).length;

  return (
    <button
      type="button"
      onClick={onToggle}
      className="relative after:absolute after:inset-x-0 after:-inset-y-[7px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FBF3DF] hover:bg-[#F3E4BE] border border-[#C9962E] text-[#2B2118] text-xs font-extrabold shadow-md transition-colors whitespace-nowrap"
    >
      <Target className="w-3.5 h-3.5 text-[#14524A] shrink-0" />
      <span>{STRINGS.objectives.title}</span>
      <span className="tabular-nums-latin text-[#14524A]">
        {completedCount}/{currentObjectives.length}
      </span>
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
  embedded = false,
}: ObjectivesProps) {
  const currentObjectives = state.objectives.filter(
    (obj) => obj.level === state.level
  );
  const completedCount = currentObjectives.filter((o) => o.completed).length;

  const card = isOpen ? (
    <section className="panel-rise mt-1.5 w-[275px] max-w-[calc(100vw-24px)] max-h-[calc(100dvh-176px)] parchment-panel border border-[#C9962E] shadow-2xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 pt-3 pb-1.5 border-b border-[#E3D3AC] panel-pinned-header">
        <span className="text-xs font-extrabold text-[#2B2118]">
          {STRINGS.levelTitles[state.level]}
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

      <div className="flex-1 overflow-y-auto parchment-scroll px-3 py-2">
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
                          {display.progressText}
                        </div>
                        <div className="h-1.5 mt-1 rounded-full bg-[#E8D9B5] overflow-hidden">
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
            </li>
          );
        })}
      </ul>

      {(() => {
        const pg = state.personalGoal;
        const choices = personalGoalChoices(state);
        return (
          <div className="pt-2 mt-1.5 border-t border-[#E3D3AC]">
            <div className="text-xs font-extrabold text-[#2B2118]">
              مستواك الشخصي {pg?.level ?? 1} — أهداف اختيارية لا نهائية
            </div>
            <div className="text-[11px] text-[#6F5C43] pb-1.5">
              اختر ما يناسب مملكتك، غيّره أو أجّله في أي وقت — اللعب الحر لا يُقفل أبدًا.
            </div>
            {pg?.chosen && (
              <div className="text-xs font-bold text-[#14524A] bg-[#E9F3E4] border border-[#C6DFBC] rounded-xl px-2.5 py-2 mb-1.5">
                {pg.chosen.labelAr}
                <div className="text-[11px] text-[#6F5C43] tabular-nums-latin">
                  {Math.min(personalGoalMetric(state, pg.chosen.category), pg.chosen.target)} / {pg.chosen.target}
                </div>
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
                    <div className="font-bold leading-snug">{c.labelAr}</div>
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
              تأجيل الهدف — ألعب بحرية
            </button>
          </div>
        );
      })()}

      {state.chronicle && state.chronicle.length > 0 && (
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
