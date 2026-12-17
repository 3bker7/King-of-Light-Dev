// V3.757 — movement self-spouseId is no marriage. A citizen whose
// spouseId points at himself is single on the people panel (V3.755)
// and marriageable (V3.754), yet movement weighed him as married:
// the family-move gate blocked him and family facts said married.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { familyFactsOf } from '../src/game/movementView';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.757', GAME_VERSION === 'V3.757', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null, ...over,
});

const self = mk({ id: 601, spouseId: 601 });
const husband = mk({ id: 602, spouseId: 603 });
const wife = mk({ id: 603, gender: 'f', spouseId: 602 });
const stale = mk({ id: 604, spouseId: 9998 });
const plain = mk({ id: 605 });
const facts = familyFactsOf([self, husband, wife, stale, plain]);
check('self-spouse adult is not married in movement facts',
  facts.get(601)?.married === false, JSON.stringify(facts.get(601)));
check('control: living spouses are married',
  facts.get(602)?.married === true && facts.get(603)?.married === true);
check('control: stale-spouse adult is not married',
  facts.get(604)?.married === false);
check('control: plain single is not married',
  facts.get(605)?.married === false);

const view = readFileSync(new URL('../src/game/movementView.ts', import.meta.url), 'utf8');
check('family facts exclude the self link',
  /married: c\.spouseId != null && c\.spouseId !== c\.id && livingIds\.has\(c\.spouseId\)/.test(view));
const decisions = readFileSync(new URL('../src/game/movementDecisions.ts', import.meta.url), 'utf8');
check('family-move gate excludes the self link',
  /citizen\.spouseId != null &&\s*citizen\.spouseId !== citizen\.id &&/.test(decisions));

console.log(`\n==== V3.757 MOVEMENT SELF SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
