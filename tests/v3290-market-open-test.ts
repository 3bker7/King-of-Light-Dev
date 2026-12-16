// V3.290 market opening on dev: capped ingress flag flipped after
// candidate rules were published to king-of-light-5f457 (2026-12-15
// 16:09 EET, read back) and composite indexes created. Player texts
// describe the open market with its daily cap and 5% fee, and the
// market entry is visible to a level-1/local player (no silent
// absence). Two-real-account phone proof remains owed.
import { readFileSync } from 'node:fs';
import {
  MARKET_OPEN_AR,
  SHARED_BOURSE_CLIENT_WRITES_CLOSED,
  SHARED_MARKET_INGRESS_CLOSED,
} from '../src/net/auditSecurity';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  if (ok) { pass++; } else { fail++; console.log('FAIL', name, extra); }
};
const read = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('docs/audits/firestore-rules-release.json'));

check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('market ingress open', SHARED_MARKET_INGRESS_CLOSED === false);
check('bourse client writes still closed',
  SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
check('manifest marketOpen under published rules + candidate delta declared (V3.351)',
  manifest.status === 'candidate-unpublished-visa-origin+referral' && manifest.marketOpen === true
  && typeof manifest.publishedRulesSha256 === 'string'
  && manifest.publishedRulesSha256 !== manifest.repoRulesSha256
  && typeof manifest.publishedAt === 'string');

// Open-market truth: cap and fee named wherever the market speaks.
for (const [name, text] of [
  ['MARKET_OPEN_AR', MARKET_OPEN_AR],
  ['worldMarketExplainer', STRINGS.worldMarketExplainer],
] as const) {
  check(`${name} says open with cap+fee`,
    text.includes('مفتوح') && text.includes('7500')
    && text.includes('240') && text.includes('5%')
    && !text.includes('موقوف'));
}
const bourse = read('src/components/BoursePanel.tsx');
check('bourse panel says market open with cap+fee',
  bourse.includes('السوق المشترك مفتوح') && bourse.includes('7500')
  && !bourse.includes('الإيداعات والعروض الجديدة موقوفة'));
const world = read('src/net/worldMarket.ts');
check('insufficient-wallet text points at capped deposit, not closure',
  world.includes('ضمن حد اليوم 7500') && !world.includes('موقوفة مؤقتًا'));

// Level-1/local entry: TopBar market button not gated on online.
const topbar = read('src/components/TopBar.tsx');
check('market entry visible without online gate',
  topbar.includes('{onOpenMarket && (')
  && !topbar.includes('{isOnlineWorld && onOpenMarket && (')
  && topbar.includes('<span>السوق</span>'));
const overlay = read('src/components/MarketOverlay.tsx');
check('overlay explains sign-in when local',
  overlay.includes('سجّل الدخول عبر «العالم المشترك»'));

console.log(`v3290 market-open: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
