// V3.832 — Advisor «المواد الأساسية» panel: deriveMaterialChainPulse
// builds authorityLineAr and each chain lineAr as short visual lines
// joined with '\n', but AdvisorOverlay rendered both without
// whitespace-pre-line, so the browser swallowed the breaks and the
// player read one long visual line. Against احمد's 2026-12-17 law
// (details in full must not reach 12 words).
import { readFileSync } from 'node:fs';
import { deriveMaterialChainPulse } from '../src/game/materialChains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

// Behavioural: real fresh state, one-minute simulation, real pulse.
const T = Date.now();
let sim = createFreshGameState(T, 11, createSeededRng(11), undefined, undefined, true);
for (let i = 0; i < 3600; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
const pulse = deriveMaterialChainPulse(sim);
check('authority line has real breaks', pulse.authorityLineAr.includes('\n'),
  pulse.authorityLineAr);
check('authority lines under 12 words', allShort(pulse.authorityLineAr),
  pulse.authorityLineAr);
check('six chains present', pulse.chains.length === 6,
  String(pulse.chains.length));
check('every chain line has real breaks',
  pulse.chains.every((c) => c.lineAr.includes('\n')),
  pulse.chains.map((c) => c.id).join(','));
check('every chain visual line under 12 words',
  pulse.chains.every((c) => allShort(c.lineAr)),
  pulse.chains.map((c) => c.lineAr).join(' | '));
check('joined chain text would break the law without breaks',
  pulse.chains.some((c) => words(c.lineAr.replace(/\n/g, ' ')) >= 12),
  pulse.chains.map((c) => words(c.lineAr.replace(/\n/g, ' '))).join(','));

// Render: advisor panel must preserve those breaks on the player's face.
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
check('authority line preserves breaks',
  /whitespace-pre-line[^>]*>\{materialPulse\.authorityLineAr\}/.test(advisor), '');
check('chain lines preserve breaks',
  /whitespace-pre-line[^>]*>\{chain\.lineAr\}/.test(advisor), '');

console.log(`\nv3832: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
