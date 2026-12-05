// The grammar checks of D08. Run: npx tsx tests/noor-brain-grammar-test.ts
//
// The fixture lines below are AUTHORED: they are taken from the design material's own example table (D08 section 12) and from what a
// speaker of Egyptian would say. They are not real recorded speech and they are not measurements. The corpus figures at the end are
// measurements, on text that is outside the repo.
import { readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { checkGrammar, featuresOf, MAX_CLAUSES } from '../src/ai/noor-brain/Grammar';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const ok = (t: string) => checkGrammar(t).pass;
const bad = (t: string, rule: string) => checkGrammar(t).rules.some((r) => r.startsWith(rule));

// authored fixtures: lines that are grammatical must pass
for (const [line, what] of [
  ['مولاي، أرجو أن تنظر في الالتماس', 'a formal request to the king'],
  ['ممكن تساعدني في طلب المعاش؟', 'a polite request'],
  ['أنا مش موافق على السعر ده', 'a negated nominal sentence'],
  ['ادفع اللي عليك يا فلاح', 'a command'],
  ['إنت بعت الأرض لمين؟', 'a question'],
  ['أمرك يا سيدي، هجيب الورق', 'a deferential answer'],
  ['إحنا بنزرع خضار ف جنينتنا.', 'first person plural present'],
  ['مفيش فلوس', 'negated existence with its own ش'],
  ['مظنش إنه جاي', 'a ش negation with no ما, which Egyptian allows'],
] as [string, string][]) check(`accepts ${what}`, ok(line), line);

// authored fixtures: lines that break a rule must fail, and name the rule
check('person: هو with a بت verb', bad('هو بتروح السوق', 'AGR'), JSON.stringify(checkGrammar('هو بتروح السوق').rules));
check('person: أنا with a بت verb', bad('أنا بتاكل', 'AGR'));
check('number: إنتوا with a singular verb', bad('إنتوا بتروح', 'AGR'));
check('negation: ما with a present verb and no ش', bad('ما بدفع الضرائب', 'NEG'), JSON.stringify(checkGrammar('ما بدفع الضرائب').rules));
check('negation: two negations in one clause', bad('مش عارف وأنا ما دفعتش', 'NEG-03'));
check('clause: a line that ends on a word needing a complement', bad('أرجو يوضع يا عم رجب ذلك أن', 'BND-04'));
check(`clause: more than ${MAX_CLAUSES} independent clauses`, bad('هو قال وأنا قلت وإحنا قعدنا وهو مشي', 'BND-01'));

// a rule the design material proposed and the evidence refused: a question word with no question mark is NOT a failure
check('a question word with no mark passes: spoken Egyptian asks by intonation', ok('مين رفض الطلب'), '');
check('but a line meant to ask with no marker at all fails', !checkGrammar('أنا مش فاهم', { act: 'ask', stance: 0 }).pass);

// the checks never rewrite and never relabel
const v = checkGrammar('هو بتروح السوق');
check('a failed line carries no corrected text', !('text' in v) && !('fixed' in v));
check('a failed line still reports what was read off it', v.features.subject === 'هو' && v.features.presentVerb === 'بتروح');

// measurements on real text, when the corpus is present on this machine (it is not in the repo)
const corpusPath = '/tmp/clean4/clean.txt';
if (existsSync(corpusPath)) {
  const corpus = readFileSync(corpusPath, 'utf8').split('\n').map((s) => s.trim()).filter((s) => s.length > 2);
  const rejected = corpus.filter((l) => !ok(l)).length;
  check(`real Egyptian lines are rarely rejected: ${rejected} of ${corpus.length}`, rejected / corpus.length < 0.01, `${(100 * rejected / corpus.length).toFixed(2)}%`);
  let caught = 0, tried = 0;
  for (const l of corpus) {
    const w = l.split(/\s+/);
    for (let i = 0; i < w.length - 1; i++) {
      if (w[i] === 'ما' && /ش$/.test(w[i + 1]) && /^ب/.test(w[i + 1])) {
        const b = [...w]; b[i + 1] = b[i + 1].slice(0, -1); // the ش is dropped
        if (ok(l) && !ok(b.join(' '))) caught++;
        tried++; break;
      }
    }
    if (tried >= 200) break;
  }
  check(`a dropped ش after a present verb is caught: ${caught} of ${tried}`, caught / Math.max(1, tried) > 0.5);
} else console.log('SKIP corpus measurements: the corpus is not on this machine');

console.log(`RESULT: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
