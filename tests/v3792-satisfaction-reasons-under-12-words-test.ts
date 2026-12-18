// V3.792 — satisfaction reasons obey under-12-words law on screen.
// The panel collapsed \n (no whitespace-pre-line), so split lines
// rendered as one long paragraph; arrears parts joined with a space
// and the mosque clause appended to the score line the same way.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const fresh = createFreshGameState();
const reasons = satisfactionReasons({ ...fresh, arrears: 50, hungerFlag: true });

for (const r of reasons) {
  for (const [kind, text] of [['reason', r.reasonAr], ['advice', r.adviceAr]] as const) {
    const lines = text.split('\n');
    check(`${r.id} ${kind} every line under 12 words`,
      lines.every((l) => words(l) < 12),
      lines.map((l) => `${words(l)}:${l}`).join(' | '));
  }
}

const ent = reasons.find((r) => r.id === 'entertainment');
check('mosque clause on its own line',
  !!ent && ent.reasonAr.split('\n').some((l) => l.includes('لوجود مسجد قائم')),
  ent?.reasonAr);
check('mosque meaning kept',
  !!ent && ent.reasonAr.includes('مش لعدد حضور الصلاة'), ent?.reasonAr);

const arr = reasons.find((r) => r.id === 'arrears');
check('arrears reason present', !!arr, JSON.stringify(reasons.map((r) => r.id)));
check('arrears amount kept', !!arr && arr.reasonAr.includes('50'), arr?.reasonAr);
check('arrears parts on separate lines',
  !!arr && arr.reasonAr.split('\n').length >= 2, arr?.reasonAr);

const panel = readFileSync(new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
check('panel renders reason line breaks',
  /whitespace-pre-line[^"]*">\{r\.reasonAr\}/.test(panel) ||
  /className="[^"]*whitespace-pre-line[^"]*">\{r\.reasonAr\}/.test(panel));
check('panel renders advice line breaks',
  panel.includes('whitespace-pre-line') &&
  panel.split('whitespace-pre-line').length >= 3);

check('version is V3.792', GAME_VERSION === 'V3.792', GAME_VERSION);
console.log(`\n==== V3.792 SATISFACTION REASONS UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
