// The question the outside pass asked, now that the parent link exists: what share of children end up in a different
// class from the parent they came out of, split upward and downward and by the parent's class.
// Run: npx tsx sandbox-tests/noor-brain-mobility-measured.ts [years] [seed,seed,...]
import { Kingdom } from '../src/ai/noor-brain/economy/KingdomEconomy';
import { makeConfig } from '../src/ai/noor-brain/economy/EconomyConfig';
import { generationalMobility, type Track, type ClassLabel } from '../src/ai/noor-brain/economy/EconomyClassMobility';

const CLASSES: ClassLabel[] = ['poor', 'middle', 'rich'];
const years = Math.max(1, Math.trunc(Number(process.argv[2] ?? 40)) || 40);
const seeds = (process.argv[3] ?? '11,42,101,4242,7777,20261209').split(',').map((x) => Math.trunc(Number(x)));
const RELIEF = process.argv[4] === 'relief';

for (const seed of seeds) {
  const k = new Kingdom(makeConfig({ seed, relief_enabled: RELIEF }));
  const tracks = new Map<number, Track & { parentStable?: number }>();
  let births = 0, linkedBirths = 0;
  for (let y = 1; y <= years; y++) {
    const before = k.w.n;
    k.step();
    const w = k.w;
    const n = w.n;
    if (n > before) { births += n - before; }
    for (let i = 0; i < n; i++) {
      const sid = w.stable[i];
      const cls = (CLASSES[w.cls[i]] ?? 'poor') as ClassLabel;
      const wealth = w.cash[i] + w.land[i] * w.land_price + w.cap_[i];
      const parentIdx = w.parent[i];
      const parentStable = parentIdx >= 0 && parentIdx < n ? w.stable[parentIdx] : undefined;
      if (parentStable !== undefined) linkedBirths++;
      const t = tracks.get(sid) ?? { id: sid, years: [], parentId: parentStable };
      t.years.push({ year: y, cls, wealth });
      if (t.parentId === undefined && parentStable !== undefined) t.parentId = parentStable;
      tracks.set(sid, t);
    }
  }
  const list: Track[] = [...tracks.values()];
  const withParent = list.filter((t) => t.parentId !== undefined).length;
  const m = generationalMobility(list);
  console.log(`${RELIEF ? 'relief ' : 'none   '} seed ${seed}: people tracked ${list.length}, with a parent link ${withParent}, pairs read ${m.pairs} | changed class ${m.changed} (${(m.changedShare * 100).toFixed(1)}%) upward ${m.upward} downward ${m.downward}`);
  for (const c of CLASSES) {
    const row = m.byParentClass[c];
    if (row && row.children > 0) console.log(`   parent ${c}: children ${row.children}, changed ${row.changed} (${(row.changedShare * 100).toFixed(1)}%)`);
  }
}
