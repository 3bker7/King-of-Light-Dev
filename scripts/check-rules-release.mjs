import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../docs/audits/firestore-rules-release.json', import.meta.url), 'utf8'));
const hash = createHash('sha256').update(rules).digest('hex');
if (hash !== manifest.repoRulesSha256) {
  console.error(`rules hash mismatch: repo=${hash} manifest=${manifest.repoRulesSha256}`);
  process.exit(1);
}
if (manifest.marketOpen && manifest.publishedRulesSha256 !== hash) {
  console.error('marketOpen requires published rules hash to match repo rules');
  process.exit(1);
}
console.log(`rules-release ok: ${manifest.status}, marketOpen=${manifest.marketOpen}, sha256=${hash}`);
