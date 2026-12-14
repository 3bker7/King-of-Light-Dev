// V3.206 Ahmed: who wants rich from zero saves (no best food/drink/
// leisure), repeats project after project toward millionaire, or is
// satisfied with 1-2 projects (small ambition) and spends normally.
import { ambitionSavingProfile, discretionaryAboveAmbition } from '../src/game/ambitionSaving';
import { chooseNeedGood, HUMAN_NEEDS } from '../src/game/humanNeeds';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n}`); };
const t = (ambition: string) => ({ ambition } as any);

// Ambitious never satisfied: reserve repeats after every project.
check('ambitious 0 projects saving reserve >0 variable', ambitionSavingProfile(t('ambitious'), 0).reserveGold > 100);
check('ambitious 5 projects still saving (millionaire path)', ambitionSavingProfile(t('ambitious'), 5).saving && ambitionSavingProfile(t('ambitious'), 5).mode === 'millionaire');
// Small ambition satisfied at 1-2 projects, then spends normally.
check('driven saving before 2 projects', ambitionSavingProfile(t('driven'), 1).reserveGold > 50);
check('driven satisfied at 2 projects reserve 0', ambitionSavingProfile(t('driven'), 2).reserveGold === 0 && ambitionSavingProfile(t('driven'), 2).mode === 'satisfied');
check('balanced satisfied at 1 project', ambitionSavingProfile(t('balanced'), 1).reserveGold === 0);
check('content/easygoing never reserve', ambitionSavingProfile(t('content'), 0).reserveGold === 0 && ambitionSavingProfile(t('easygoing'), 0).reserveGold === 0);
// Reserve protected, surplus spendable: rich ambitious can spend above it.
check('ambitious wealth 100 discretionary negative (saves)', discretionaryAboveAmbition(100, t('ambitious'), 0) < 0);
check('ambitious wealth 400 discretionary surplus >0', discretionaryAboveAmbition(400, t('ambitious'), 0) > 0);
// Not fixed: same trait, different citizens/events save differently.
const r1 = ambitionSavingProfile(t('ambitious'), 0, { citizenId: 1 }).reserveGold;
const r2 = ambitionSavingProfile(t('ambitious'), 0, { citizenId: 2 }).reserveGold;
check('same trait different citizens different reserve', r1 !== r2);
const cautious = ambitionSavingProfile(t('ambitious'), 0, { citizenId: 1, recentEvents: ['job_lost'], eventMonths: [10], currentMonth: 10 }).reserveGold;
const confident = ambitionSavingProfile(t('ambitious'), 0, { citizenId: 1, recentEvents: ['job_gained'], eventMonths: [10], currentMonth: 10 }).reserveGold;
check('job loss raises reserve, new job lowers it', cautious > r1 && confident < r1);
const family = ambitionSavingProfile(t('ambitious'), 0, { citizenId: 1, householdSize: 5, married: true }).reserveGold;
check('family/marriage raises reserve (future to save for)', family > r1);
check('poor ambitious saves, rich content spends', discretionaryAboveAmbition(50, t('ambitious'), 0, { citizenId: 1 }) < 0 && discretionaryAboveAmbition(50, t('content'), 0) === 50);
// Saving citizen buys substitute, not best food/drink.
const need = HUMAN_NEEDS.find((n: any) => n.kind === 'drink') ?? HUMAN_NEEDS[0];
const stock = () => 5; const price = (g: string) => (g === need.good ? 20 : 8);
const normal = chooseNeedGood(need as any, stock as any, price as any, 10000, 200);
const saving = chooseNeedGood(need as any, stock as any, price as any, 10000, 200, { substituteOnly: true });
check('normal buys premium good', normal?.good === need.good && !normal?.isSubstitute);
check('saving buys cheaper substitute only', saving?.good === need.substitute && !!saving?.isSubstitute);
console.log(`${pass} pass, ${fail} fail`); if (fail) process.exit(1);
