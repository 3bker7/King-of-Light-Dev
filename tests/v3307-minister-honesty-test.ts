// V3.313 — minister honesty: appointment / budget / decisions do
// not exist in the game yet (plan only), and the palace offices say
// so plainly, naming who actually decides. A stray minister field
// in a save appoints nobody. No numbers or logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { ministerStatusView } from '../src/game/minister';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const view = ministerStatusView({});
ok(view.implemented === false && view.appointed === false, 'no minister implemented or appointed');
ok(view.budgetGold === null && view.decisionsMade === 0, 'no budget, no delegated decisions');
const text = view.linesAr.join(' ');
ok(text.includes('مفيش وزير معيّن') && text.includes('مفيش زر تعيين أو عزل'), 'appointment absence declared');
ok(text.includes('مفيش ميزانية وزير ولا أجر ولا رسم'), 'budget/salary/fee absence declared');
ok(text.includes('إنت اللي بتقرر') && text.includes('المستشار بيقترح بس ومش بينفّذ'), 'king decides, advisor only recommends');
ok(text.includes('مفيش وزير بيتصرف') && text.includes('وانت غايب'), 'no minister acts during absence');
ok(text.includes('الخطة مش نظام شغال') && text.includes('مفيش معاد مضمون'), 'plan is not a working system, no promised date');

// A forged/stray minister field appoints nobody and grants nothing.
const forged = ministerStatusView({ minister: { citizenId: 1, budgetGold: 99999 } });
ok(forged.appointed === false && forged.budgetGold === null && forged.decisionsMade === 0,
  'stray minister field in save grants nothing');

// No minister entity or appointment path hides elsewhere in src:
// the only player-facing minister text is the honest card.
const overlay = readFileSync(new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');
ok(overlay.includes('ministerStatusView(state)'), 'palace offices read the one minister view');
ok(overlay.includes('الوزير — تعيين وميزانية وقرار'), 'minister card titled appointment/budget/decision');
const types = readFileSync(new URL('../src/game/types.ts', import.meta.url), 'utf8');
ok(!/\bminister\b/i.test(types), 'no minister entity in game types (plan only)');

console.log(`v3307 minister honesty: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
