import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../docs/audits/firestore-rules-release.json', import.meta.url), 'utf8'));
const hash = createHash('sha256').update(rules).digest('hex');
if (hash !== manifest.repoRulesSha256) {
  console.error(`rules hash mismatch: repo=${hash} manifest=${manifest.repoRulesSha256}`);
  process.exit(1);
}
// V3.351: repo rules may carry an UNPUBLISHED candidate delta
// (visa-origin snapshot) while the market stays open under the
// previously published rules. That is allowed only when the
// manifest says so plainly: candidate status, published hash
// still recorded and different from the repo hash. A 'published'
// status must still match the repo hash exactly, and marketOpen
// always requires a recorded published hash.
if (manifest.status === 'published' && manifest.publishedRulesSha256 !== hash) {
  console.error('published status requires published rules hash to match repo rules');
  process.exit(1);
}
if (manifest.marketOpen && !manifest.publishedRulesSha256) {
  console.error('marketOpen requires a recorded published rules hash');
  process.exit(1);
}
if (manifest.status !== 'published'
  && manifest.publishedRulesSha256 === hash) {
  console.error('candidate status but repo rules equal published rules: record the publish or the delta');
  process.exit(1);
}
console.log(`rules-release ok: ${manifest.status}, marketOpen=${manifest.marketOpen}, sha256=${hash}`);
