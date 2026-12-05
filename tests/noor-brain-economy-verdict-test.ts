// The scorecard behind the verdict: every figure the verdict document quotes, produced by running this file.
//
// Run: npx tsx tests/noor-brain-economy-verdict-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { scorecard } from '../src/ai/noor-brain/economy/EconomySelfAssessment';
import type { Tape } from '../src/ai/noor-brain/economy/EconomyFirms';

const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const t0 = Date.now();
const sc = scorecard(tape, [20261205, 1]);
console.log(JSON.stringify(sc, null, 2));
console.log(`\ncomputed in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
