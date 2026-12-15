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
      'التعيين: مفيش وزير معيّن في مملكتك، ومفيش زر تعيين أو عزل دلوقتي — المنصب نفسه لسه مش موجود في اللعبة.',
      'الميزانية: مفيش ميزانية وزير ولا أجر ولا رسم بيتنقص من خزينتك باسمه؛ أي ذهب بيتحرك بيتحرك بقرارك أو بنظام معلن في مكانه.',
      'القرار: مفيش حد بيقرر أو يصرف أو يوافق على طلبات بالنيابة عنك؛ إنت اللي بتقرر، والمستشار بيقترح بس ومش بينفّذ، وكل ديوان بيشغّل نظامه المعلن.',
      'في غيابك: المملكة بتتحسب إنتاجها وأجورها وشهورها زي ما هي، ومفيش وزير بيتصرف أو يوافق على حاجة وانت غايب.',
      'الوزير مخطط له على الورق بس، والخطة مش نظام شغال — مفيش معاد مضمون لوصوله، ومش هنوعدك بحاجة لسه ما اتبنتش.',
    ],
  };
}
