// V3.814 — funding-source toast obeys under-12-words law (احمد
// 2026-12-17): valve + istisna' were joined into one visible toast
// line (14 words), and coin/land/build notes were joined the same
// way; the toast span also swallowed line breaks.
import { readFileSync } from 'node:fs';
import {
  describeFundingSourcesAr,
  type ConstructionFundingPlan,
} from '../src/game/construction';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const plan = (over: Partial<ConstructionFundingPlan>): ConstructionFundingPlan => ({
  cost: 500,
  fromTreasury: 100,
  fromValve: 0,
  fromIstisna: 0,
  ok: true,
  shortfall: 0,
  istisnaBlock: null,
  pledgeCubeId: null,
  ...over,
});

const both = describeFundingSourcesAr(
  plan({ fromValve: 150, fromIstisna: 250 }), 0.1) ?? '';
const oldJoined = both.replace(/\n/g, ' · ');
check('old joined funding line broke the law', words(oldJoined) >= 12,
  `${words(oldJoined)} words: ${oldJoined}`);
const lines = both.split('\n');
check('each funding source is its own line', lines.length === 2, both);
check('every funding line under 12 words',
  lines.every((l) => words(l) < 12), lines.join(' | '));
check('valve amount preserved', (lines[0] ?? '').includes('150'), lines[0] ?? '');
check('istisna amount and margin preserved',
  (lines[1] ?? '').includes('250') && (lines[1] ?? '').includes('25'), lines[1] ?? '');
check('istisna term preserved', (lines[1] ?? '').includes('أشهر'), lines[1] ?? '');

const valveOnly = describeFundingSourcesAr(plan({ fromValve: 80 }), 0.1) ?? '';
check('single source stays one short line',
  !valveOnly.includes('\n') && words(valveOnly) < 12, valveOnly);
check('treasury-only funding stays silent',
  describeFundingSourcesAr(plan({}), 0.1) === null);

const gameState = readFileSync(
  new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
check('coin note no longer glued to funding note',
  !gameState.includes('`${coinNote} — ${fundingNote}`'));
check('land/build funding parts no longer joined in one line',
  !gameState.includes("fundingParts.join(' · ')"));
check('multi-buy funding notes no longer joined in one line',
  !gameState.includes("fundingNotes.join(' · ')"));

const toasts = readFileSync(
  new URL('../src/components/Toasts.tsx', import.meta.url), 'utf8');
check('toast message preserves line breaks',
  (toasts.match(/whitespace-pre-line/g) ?? []).length >= 2);

check('version is V3.814', GAME_VERSION === 'V3.814', GAME_VERSION);

console.log(`\n==== V3.814 FUNDING SOURCES LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
