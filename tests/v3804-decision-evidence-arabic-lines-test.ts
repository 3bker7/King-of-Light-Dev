// V3.804 — decision evidence on the citizen card is Arabic, short lines.
// A leisure_visit record carries up to 4 factors whose keys are raw
// English (venue themeId + need/trait/memory/relationship/goal/wage);
// only 'mood' had an Arabic label, so the card showed e.g.
// «الأدلة: theater: 5 · need: 40 · trait: 10 · mood: +20» — English
// technical keys on the player's face, joined into one line, against
// احمد law (2026-12-17): no technical wording, details under 12 words.
// Every known key now has an Arabic label (venue via STRINGS.themes),
// an unknown key reads «عامل مسجل» (never the raw key), and each
// factor renders on its own line. No decision logic/numbers change.
import { readFileSync } from 'node:fs';
import { latestDecisionEvidence } from '../src/game/decisionEvidence';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : ` ${d}`}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Real leisure_visit record shape (spending.ts): venue themeId first,
// then engine factors, capped at 4.
const log = [{
  citizenId: 7, month: 6, action: 'leisure_visit',
  factors: [
    { key: 'theater', weight: 5 },
    { key: 'need', weight: 40 },
    { key: 'trait', weight: 10 },
    { key: 'mood', weight: 20 },
  ],
  outcome: 1,
}];
const view = latestDecisionEvidence(log, 7);
check('view exists', !!view);
const joined = view ? view.factorsAr.join(' · ') : '';
check('no raw English factor key on the face',
  !!view && !/[A-Za-z]/.test(joined), joined);
check('venue factor named in Arabic (مسرح) with its weight',
  !!view && view.factorsAr.some((f) => f.includes('مسرح') && f.includes('5')),
  joined);
check('engine factors named in Arabic with weights kept',
  !!view &&
  view.factorsAr.some((f) => f.includes('الحاجة') && f.includes('40')) &&
  view.factorsAr.some((f) => f.includes('الطبع') && f.includes('10')) &&
  view.factorsAr.some((f) => f.includes('المزاج') && f.includes('+20')),
  joined);
check('each factor line under 12 words',
  !!view && view.factorsAr.length === 4 &&
  view.factorsAr.every((f) => words(f) < 12), joined);

// Unknown/future key: honest Arabic, never the raw key.
const unknown = latestDecisionEvidence([{
  citizenId: 7, month: 6, action: 'leisure_visit',
  factors: [{ key: 'some_future_key', weight: 3 }], outcome: 1,
}], 7);
check('unknown factor key never shown raw',
  !!unknown && !/[A-Za-z]/.test(unknown.factorsAr.join(' ')) &&
  unknown.factorsAr[0].includes('3'),
  JSON.stringify(unknown));

// Card renders each factor on its own line (no join into one line).
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
check('card maps factors to separate lines',
  card.includes('decisionView.factorsAr.map') &&
  !card.includes("decisionView.factorsAr.join(' · ')"));

check('version stamp V3.804', GAME_VERSION === 'V3.804', GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
