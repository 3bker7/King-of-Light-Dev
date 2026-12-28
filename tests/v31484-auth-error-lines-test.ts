// V3.1484 — playerAuthErrorAr returns real multi-line messages
// (each line under 12 words), but every auth-error render site
// collapsed the breaks into one 12+ word block on the player's
// face, against احمد's law that full details never reach 12
// words. All auth-error faces now render the line breaks.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { playerAuthErrorAr } from '../src/net/worldAuth';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1484, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31484-auth-error-lines-test.ts'"));

// The defect messages themselves: real breaks, short lines,
// collapsed total reaches 12+ words.
for (const code of [
  'auth/email-already-in-use',
  'auth/web-storage-unsupported',
  'auth/account-exists-with-different-credential',
  'auth/unauthorized-domain',
  'auth/popup-blocked',
]) {
  const msg = playerAuthErrorAr(new Error(`Firebase: Error (${code})`), 'x');
  ok(`${code} has real break`, msg.includes('\n'), msg);
  ok(`${code} lines under 12 words`,
    msg.split('\n').every((l) => words(l) < 12), msg);
  ok(`${code} collapsed reaches 12 words`, words(msg) >= 12,
    `${words(msg)}: ${msg}`);
}

// Every render site must preserve the breaks.
const css = readFileSync('src/index.css', 'utf8');
const entryErrRule = css.match(/\.entry-auth-error\s*\{([^}]*)\}/)?.[1] ?? '';
ok('entry auth error CSS keeps breaks',
  /white-space:\s*pre-line/.test(entryErrRule), entryErrRule);

const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
const sharedSites = [...shared.matchAll(/<p[^>]*className="([^"]*)">\s*\{authError\}/g)];
ok('shared world auth error sites found', sharedSites.length === 2,
  String(sharedSites.length));
ok('shared world auth error keeps breaks',
  sharedSites.every((m) => m[1].includes('whitespace-pre-line')),
  sharedSites.map((m) => m[1]).join(' | '));

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const entrySites = [...entry.matchAll(/className="entry-auth-error[^"]*"/g)];
ok('entry auth error sites found', entrySites.length === 4,
  String(entrySites.length));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
