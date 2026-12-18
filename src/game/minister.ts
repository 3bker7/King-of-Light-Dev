/**
 * V3.307 — minister honesty: appointment / budget / decisions.
 *
 * There is no minister in the game today: no minister entity in
 * GameState, no appointment or dismissal path, no minister budget,
 * salary or fee, and no decision engine acting in the player's name.
 * A detailed plan exists (PLANS/plans/plan-prompt16-minister-
 * 2026-12-01.md) but a plan is not a working system, and this view
 * says so on the player's face instead of implying an office that
 * does not exist. Who actually decides today is named honestly:
 * the king (the player) decides, the advisor only recommends, and
 * each office runs its own system. During absence the simulation
 * settles production, wages and months — no minister acts.
 *
 * A stray `minister` field in an old or forged save appoints
 * nobody: it is not read anywhere and grants no budget or power.
 */
export interface MinisterStatusView {
  implemented: boolean;
  appointed: boolean;
  budgetGold: number | null;
  decisionsMade: number;
  linesAr: string[];
}

export function ministerStatusView(state: unknown): MinisterStatusView {
  void state;
  return {
    implemented: false,
    appointed: false,
    budgetGold: null,
    decisionsMade: 0,
    linesAr: [
      'مفيش وزير معيّن، ومفيش زر تعيين أو عزل.',
      'المنصب نفسه لسه مش موجود باللعبة.',
      'مفيش ميزانية وزير ولا أجر ولا رسم.',
      'الذهب يتحرك بقرارك أو نظام معلن.',
      'إنت اللي بتقرر، محدش بالنيابة عنك.',
      'المستشار بيقترح بس ومش بينفّذ.',
      'غيابك يتسوّى عند عودتك، حتى 90 يوم مملكة.',
      'مفيش وزير بيتصرف وانت غايب.',
      'الخطة مش نظام شغال، مخطط ورقي بس.',
      'مفيش معاد مضمون لوصوله.',
    ],
  };
}
