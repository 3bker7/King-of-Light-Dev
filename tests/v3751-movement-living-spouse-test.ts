// V3.751 — movement reads a living spouse, not raw spouseId. A
// stale-spouse adult is single on the people panel (V3.743), yet
// movement treated him as married: the family-move gate blocked
// him and his family want weighed as a married man's.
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

check('version is V3.751', GAME_VERSION === 'V3.751', GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null, ...over,
});

const stale = mk({ id: 501, spouseId: 9998 });
const husband = mk({ id: 502, spouseId: 503 });
const wife = mk({ id: 503, gender: 'f', spouseId: 502 });
const plain = mk({ id: 504 });
const facts = familyFactsOf([stale, husband, wife, plain]);
check('stale-spouse adult is not married in movement facts',
  facts.get(501)?.married === false, JSON.stringify(facts.get(501)));
check('control: living spouses are married',
  facts.get(502)?.married === true && facts.get(503)?.married === true);
check('control: plain single is not married',
  facts.get(504)?.married === false);

const view = readFileSync(new URL('../src/game/movementView.ts', import.meta.url), 'utf8');
check('family facts do not read raw spouseId',
  !/married: c\.spouseId != null,/.test(view));
const decisions = readFileSync(new URL('../src/game/movementDecisions.ts', import.meta.url), 'utf8');
check('family-move gate does not read raw spouseId',
  !/const married = citizen\.spouseId != null/.test(decisions));

console.log(`\n==== V3.751 MOVEMENT LIVING SPOUSE: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
