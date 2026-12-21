// V3.2051 — advisor observatory headers printed fixed plural
// «مشاريع خاصة قائمة: 1 مشروع», «طلبات استثمار معلقة: 2 طلبان»
// and «أسر في خطر انشقاق: 1 أسرة» (plus its policyChain twin)
// while the counted nouns themselves agree; headers now counted
// via countedVerbAr, matching counted headers V3.2013–V3.2050.
// Display only; no measurement or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { measureKingdom } from '../src/game/integrationAudit';
import { countedVerbAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2051, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32051-observatory-headers-agreement-test.ts'"));

const src = readFileSync('src/game/integrationAudit.ts', 'utf8');
ok('source projects header counted',
  src.includes(
    "countedVerbAr(m.privateProjects, 'مشروع خاص قائم', 'مشروعان خاصان قائمان', 'مشاريع خاصة قائمة')"));
ok('source requests header counted',
  src.includes(
    "countedVerbAr(m.pendingInvestmentRequests, 'طلب استثمار معلق', 'طلبا استثمار معلقان', 'طلبات استثمار معلقة')"));
ok('source risk header counted twice',
  src.split(
    "countedVerbAr(m.defectionRiskHouseholds, 'أسرة في خطر', 'أسرتان في خطر', 'أسر في خطر')"
  ).length === 3);
ok('source fixed plural projects gone',
  !src.includes('`مشاريع خاصة قائمة:'));
ok('source fixed plural risk gone',
  !src.includes('أسر في خطر انشقاق'));

// Behavioural: fresh state mutated to each count.
const lineFor = (projects: number, requests: number) => {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
  let marked = 0;
  for (const c of s.cubes) {
    if (marked >= projects) break;
    if (c.owner === 'player') {
      c.privateOwnerId = 9000 + marked;
      if (!c.themeId && !c.secondThemeId) c.themeId = 'house';
      marked++;
    }
  }
  s.landRequests = Array.from({ length: requests },
    (_, i) => ({ id: i + 1, grantAsk: 0 }));
  return measureKingdom(s).linesAr.join('\n');
};

ok('projects 0 plural kept',
  lineFor(0, 0).includes('مشاريع خاصة قائمة: 0 مشروع'), lineFor(0, 0));
ok('projects 1 singular',
  lineFor(1, 0).includes('مشروع خاص قائم: 1 مشروع'), lineFor(1, 0));
ok('projects 2 dual',
  lineFor(2, 0).includes('مشروعان خاصان قائمان: 2 مشروعان'), lineFor(2, 0));
ok('projects 3 plural kept',
  lineFor(3, 0).includes('مشاريع خاصة قائمة: 3 مشاريع'), lineFor(3, 0));
ok('requests 1 singular',
  lineFor(0, 1).includes('طلب استثمار معلق: 1 طلب'), lineFor(0, 1));
ok('requests 2 dual',
  lineFor(0, 2).includes('طلبا استثمار معلقان: 2 طلبان'), lineFor(0, 2));
ok('requests 11 singular',
  lineFor(0, 11).includes('طلب استثمار معلق: 11 طلبًا'), lineFor(0, 11));

const risk = (n: number) =>
  `${countedVerbAr(n, 'أسرة في خطر', 'أسرتان في خطر', 'أسر في خطر')} انشقاق: ${n}`;
ok('risk forms 0/1/2/3/11',
  risk(0).startsWith('أسر في خطر') &&
  risk(1).startsWith('أسرة في خطر') &&
  risk(2).startsWith('أسرتان في خطر') &&
  risk(3).startsWith('أسر في خطر') &&
  risk(11).startsWith('أسرة في خطر'));
ok('lines under 12 words',
  [0, 1, 2, 3, 11].every((n) =>
    lineFor(n, n).split('\n').every((l) => words(l) < 12)));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
