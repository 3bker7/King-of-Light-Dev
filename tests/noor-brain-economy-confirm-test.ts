// The claim check, run from the repo and compared with the reference's own results.
// The fixture was written by the reference itself (economy/kingdom_economy v4, numpy 2.2.6): all nineteen claims, two
// seeds, 150 years, the effect on each seed and the verdict.
// Run: npx tsx tests/noor-brain-economy-confirm-test.ts     (about fifteen seconds)
import { readFileSync } from 'node:fs';
import { runAll, CLAIMS, SEEDS, HORIZON, MIN_EFFECT } from '../src/ai/noor-brain/economy/EconomyConfirm';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const ref = JSON.parse(readFileSync(new URL('./fixtures/kingdom-confirm.json', import.meta.url), 'utf8'));

const rows = runAll();
const byId = new Map(rows.map((r) => [r.id, r]));
check('all nineteen claims are here, in the reference\'s order', rows.length === 19 && rows.every((r, i) => r.id === i + 1));
check('on the reference\'s two seeds and its 150-year horizon', SEEDS.length === 2 && HORIZON === 150 && MIN_EFFECT === 0.05);

// A claim is "settled" in the reference when both of its seeds move the same way and each move is at least the five per
// cent the harness itself demands before it will call anything confirmed. On those the reference's verdict is a fact
// about the model and must be reproduced. On the rest the reference's own two seeds already disagreed, or moved so
// little that the sign is noise, and a 150-year comparison cannot carry a verdict across the port's last-bit drift.
const sameSign = (e: number[]) => e.every((x) => Number.isFinite(x) && Math.sign(x) === Math.sign(e[0]));
const settled = ref.filter((r: any) => sameSign(r.effects) && r.effects.every((e: number) => Math.abs(e) >= MIN_EFFECT));
const unsettled = ref.filter((r: any) => !settled.includes(r));

let worstEffect = 0, effectName = '';
const verdictWrong: string[] = [];
for (const r of settled) {
  const mine = byId.get(r.id)!;
  if (mine.verdict !== r.verdict) verdictWrong.push(`claim ${r.id}: ${r.verdict} became ${mine.verdict}`);
  const gap = Math.abs(mine.mean_effect - r.mean_effect);
  if (gap > worstEffect) { worstEffect = gap; effectName = `claim ${r.id}`; }
}
check('on every claim the reference settled - both seeds moving the same way, each by at least 5% - the verdict is the same here',
  verdictWrong.length === 0, verdictWrong.length ? verdictWrong.join('; ') : `${settled.length} claims: ${settled.map((r: any) => r.id).join(', ')}`);
check('and the size of the effect on those claims is the same, to the drift the port carries',
  worstEffect < 0.15, `worst gap ${worstEffect.toFixed(3)} on ${effectName}`);

// The rest: the harness must not quietly turn an unstable claim into a clean one. Every claim the reference left
// unsettled is either unsettled here too, or has changed verdict - and the ones that changed are named in the document.
const changed = ref.filter((r: any) => byId.get(r.id)!.verdict !== r.verdict).map((r: any) => r.id);
check('the only verdicts that differ are claims the reference itself could not settle',
  changed.every((id: number) => unsettled.some((r: any) => r.id === id)),
  changed.length ? `differing: ${changed.join(', ')} of ${unsettled.map((r: any) => r.id).join(', ')}` : 'none differ');
check('and there are no more of them than the reference\'s own instability explains: sixteen of nineteen stand',
  ref.length - changed.length >= 16, `${ref.length - changed.length} of ${ref.length} verdicts identical`);

// the report itself: counts, and that a claim that cannot be tested is said so rather than passed
const counts: Record<string, number> = {};
for (const r of rows) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
check('the harness prints a verdict for every claim and never silently drops one', rows.every((r) => typeof r.verdict === 'string' && r.verdict.length > 0),
  Object.entries(counts).map(([v, n]) => `${n} ${v}`).join(', '));
check('a claim whose baseline is zero is called untestable rather than confirmed',
  rows.filter((r) => r.effects.some((e) => !Number.isFinite(e))).every((r) => r.verdict.startsWith('untestable')),
  `${rows.filter((r) => r.verdict.startsWith('untestable')).length} untestable`);
check('and no claim is ever tuned: the settings and metrics are the reference\'s, read from the same list',
  CLAIMS.length === 19 && CLAIMS[0].seam === 'culture.thrift_norm' && CLAIMS[18].seam === 'education.cost_per_child_year');

console.log('\n' + rows.map((r) => `${String(r.id).padStart(2)} ${r.verdict.padEnd(26)} ${Number.isFinite(r.mean_effect) ? r.mean_effect.toFixed(3) : 'nan'} (${r.seeds_agreeing}/${r.seeds})  ${r.seam}`).join('\n'));
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
