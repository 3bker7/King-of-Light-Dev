// V3.72 — founder personas: motivations, memory, risk (ChatGPT
// summary). Candidate choice among the eligible is no longer skill
// then raw wealth: each citizen carries a derived persona —
// motivation from ambition, memory from his royal record (grants
// received, denials, tax suffered), risk appetite from ambition and
// his cash buffer — and the founder ranking reads skill first, then
// persona. Same kingdom, different people, different founders.
// Run: bun tests/v372-founder-persona-test.ts
import { founderPersona } from '../src/game/privateLand';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const cit = (ambition: string, wealth: number, royalMemory: any[] = [], deniedLandMonth?: number) => ({
  id: 1, wealth, traits: { ambition, generosity: 'balanced', sociability: 'balanced', honesty: 'balanced', piety: 'balanced' },
  royalMemory, deniedLandMonth,
} as any);

{
  const driven = founderPersona(cit('driven', 100), 60);
  const content = founderPersona(cit('content', 100), 60);
  check('driven motivation > content motivation', driven.motivation > content.motivation,
    `${driven.motivation} vs ${content.motivation}`);
  check('persona exposes motivation/memory/risk separately',
    typeof driven.motivation === 'number' && typeof driven.memory === 'number' && typeof driven.risk === 'number');
}
{
  const denied = founderPersona(cit('driven', 100, [
    { month: 58, kind: 'take_suffered', amount: 30 },
  ], 59), 60);
  const granted = founderPersona(cit('driven', 100, [
    { month: 58, kind: 'grant_received', amount: 50 },
  ]), 60);
  check('denial memory cools the persona, grant memory warms it',
    denied.memory < granted.memory, `${denied.memory} vs ${granted.memory}`);
}
{
  const buffered = founderPersona(cit('ambitious', 400), 60);
  const bare = founderPersona(cit('ambitious', 20), 60);
  check('cash buffer raises risk appetite', buffered.risk > bare.risk,
    `${buffered.risk} vs ${bare.risk}`);
  check('persona score is bounded and deterministic',
    founderPersona(cit('driven', 100), 60).score === founderPersona(cit('driven', 100), 60).score &&
    Math.abs(buffered.score) <= 100);
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
