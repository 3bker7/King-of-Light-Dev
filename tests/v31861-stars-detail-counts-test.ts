// V3.1861 — Kingdom-stars aspect details printed population,
// bourse deals, settled contracts, joined villages and operating
// services as bare counts («السكان 2», «صفقات بورصة 2، عقود
// توريد مسوّاة 3، قرى انضمت 11», «2 من 5 خدمات تعمل») while
// sibling counted faces name the noun. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { kingdomStars, starsTrustInfluenceView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1861, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31861-stars-detail-counts-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const mk = (pop: number, deals: number, contracts: number, villages: number) => ({
  ...base,
  population: pop,
  bourseReceipts: { ...(base.bourseReceipts ?? {}), seq: deals },
  supplyContracts: Array.from({ length: contracts }, (_, i) => ({
    id: `c${i}`, status: 'settled',
  })),
  villagesJoined: villages,
});
const aspect = (s: any, id: string) =>
  kingdomStars(s).aspects.find((a) => a.id === id)!;

// Dual forms (2) and many forms (11) name every counted noun.
const dual = mk(2, 2, 2, 2);
ok('people names citizens dual',
  aspect(dual, 'people').detailAr.includes('2 مواطنان'),
  aspect(dual, 'people').detailAr);
ok('world names deals dual',
  aspect(dual, 'world').detailAr.includes('2 صفقتان'),
  aspect(dual, 'world').detailAr);
ok('world names contracts dual',
  aspect(dual, 'world').detailAr.includes('2 عقدان'),
  aspect(dual, 'world').detailAr);
ok('world names villages dual',
  aspect(dual, 'world').detailAr.includes('2 قريتان'),
  aspect(dual, 'world').detailAr);

const many = mk(11, 11, 11, 11);
ok('people names citizens many',
  aspect(many, 'people').detailAr.includes('11 مواطنًا'),
  aspect(many, 'people').detailAr);
ok('world names deals many',
  aspect(many, 'world').detailAr.includes('11 صفقة'),
  aspect(many, 'world').detailAr);
ok('world names contracts many',
  aspect(many, 'world').detailAr.includes('11 عقدًا'),
  aspect(many, 'world').detailAr);
ok('world names villages many',
  aspect(many, 'world').detailAr.includes('11 قرية'),
  aspect(many, 'world').detailAr);
ok('world not bare counts',
  !/صفقات بورصة \d+،/.test(aspect(many, 'world').detailAr) &&
  !/قرى انضمت \d+\./.test(aspect(many, 'world').detailAr),
  aspect(many, 'world').detailAr);

// Culture: operating services named on both sides, verb agrees.
const culture = aspect(base, 'culture').detailAr;
ok('culture names services both sides',
  /^\d+ خدم\S* من \d+ خدمات/.test(culture), culture);
ok('culture not bare ratio',
  !/^\d+ من \d+ خدمات/.test(culture), culture);

// Trust view twin line names deals/contracts/villages too.
const trust = starsTrustInfluenceView(many).linesAr.join('\n');
ok('trust view names deals',
  trust.includes('11 صفقة'), trust);
ok('trust view names contracts',
  trust.includes('11 عقدًا'), trust);
ok('trust view names villages',
  trust.includes('11 قرية'), trust);
ok('trust view not bare counts',
  !/صفقات \d+ وعقود/.test(trust), trust);

for (const s of [dual, many]) {
  for (const a of kingdomStars(s).aspects) {
    for (const line of a.detailAr.split('\n')) {
      ok(`line under 12 words: ${line}`, words(line) < 12, line);
    }
  }
}

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no bare population detail', !src.includes('السكان ${pop}،'));
ok('no bare world detail',
  !src.includes('صفقات بورصة ${tradeDeals}'));
ok('no bare culture detail',
  !src.includes('${services} من ${earnedServiceThemes.length} خدمات'));
ok('no bare trust counts',
  !src.includes('دلوقتي صفقات ${tradeDeals}'));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound', !!game && typeof game === 'object');

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
