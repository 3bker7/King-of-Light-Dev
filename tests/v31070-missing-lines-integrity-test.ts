// V3.1070 — «ما ينقصك» generated-line integrity guard (ChatGPT
// ruling: Instinct saw lines that looked cut — «الطحينة ابن» —
// with no UI truncate and no proof those were real names; settle
// it on the FINAL composed text). Every chain theme x shortage
// variant (single input, alternatives, long chains, compound
// names, full store, degraded, unstaffed), every production
// theme's conditions, and the real daily «ما ينقصك» section are
// generated and each displayed segment must be whole: <=11 words
// (احمد law: full details under 12), no truncated/undefined
// name, separators kept, no technical/Latin word on the player
// face. Root found: OPERATING_GOOD_AR had no stone/copper, so
// brick kiln / glass furnace / gear workshop (newer chains with
// no blocker sentence) showed raw «stone في مخزن المملكة» /
// «copper في مخزن المملكة». No economy/Firebase change.
import { readFileSync } from 'node:fs';
import { computeDailyBriefing } from '../src/game/advisor';
import {
  CHAIN_RECIPES,
  getChainOperatingConditions,
} from '../src/game/chains';
import { THEMES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  OPERATING_GOOD_AR,
  getProductionOperatingConditions,
} from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

check('boot stamp at least V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);

// No UI truncation on the «ما ينقصك» render path (ChatGPT audit).
const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const listStart = overlay.indexOf('function BriefingLineList');
const listEnd = overlay.indexOf('\nfunction ', listStart + 10);
const listSrc = overlay.slice(listStart, listEnd > 0 ? listEnd : undefined);
check('«ما ينقصك» line render has no truncate/line-clamp',
  listStart >= 0 && !/truncate|line-clamp/.test(listSrc));

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, T0, undefined, true, undefined, true);
const emptyWh: any = Object.fromEntries(
  Object.keys(fresh.warehouse).map((k) => [k, 0]));
const fullWh: any = Object.fromEntries(
  Object.keys(fresh.warehouse).map((k) => [k, 99999]));
const storeOf = (v: number): any => new Proxy({}, { get: () => v });

// Root completeness: every warehouse good has an Arabic name, so
// no composed line can fall back to the raw resource key.
const unnamed = Object.keys(fresh.warehouse)
  .filter((k) => !OPERATING_GOOD_AR[k]);
check('every warehouse good has an Arabic operating name',
  unnamed.length === 0, unnamed.join(','));
check('stone named حجر', OPERATING_GOOD_AR.stone === 'حجر',
  String(OPERATING_GOOD_AR.stone));
check('copper named نحاس', OPERATING_GOOD_AR.copper === 'نحاس',
  String(OPERATING_GOOD_AR.copper));

// ── Generate every shortage line the engine can compose ──
const collected: Array<[string, string]> = [];
const chainThemes = Object.keys(CHAIN_RECIPES) as ThemeId[];
for (const themeId of chainThemes) {
  const variants: Array<[string, any]> = [
    ['empty-unstaffed', { store: storeOf(0), warehouse: emptyWh, staffed: false, degraded: false }],
    ['empty-staffed', { store: storeOf(0), warehouse: emptyWh, staffed: true, degraded: false }],
    ['full-staffed', { store: storeOf(99999), warehouse: fullWh, staffed: true, degraded: false }],
    ['degraded', { store: storeOf(0), warehouse: emptyWh, staffed: false, degraded: true }],
  ];
  for (const [label, args] of variants) {
    for (const c of getChainOperatingConditions({ themeId, ...args })) {
      collected.push([`chain/${themeId}/${label}`, c.labelAr]);
    }
  }
}
const baseCube: any = { ...fresh.cubes[0], owner: 'player' };
for (const themeId of Object.keys(THEMES) as ThemeId[]) {
  const variants: Array<[string, any, boolean, boolean]> = [
    ['empty', emptyWh, false, false],
    ['full', fullWh, true, false],
    ['degraded', emptyWh, false, true],
  ];
  for (const [label, wh, staffed, degraded] of variants) {
    const conds = getProductionOperatingConditions(
      themeId, { ...baseCube, themeId, degraded }, fresh.cubes, wh, staffed);
    for (const c of conds) collected.push([`prod/${themeId}/${label}`, c]);
  }
}
check('generated shortage lines are plentiful', collected.length >= 150,
  `n=${collected.length}`);

// ── Real daily «ما ينقصك» end-to-end: newer chains starved ──
const s: any = structuredClone(fresh);
const emptyPlayer = s.cubes.filter((c: any) => c.owner === 'player');
const wanted: ThemeId[] = [
  'brick_kiln', 'glass_furnace', 'gear_workshop', 'weaver', 'restaurant',
];
check('room to place the starved buildings', emptyPlayer.length >= wanted.length,
  `empty=${emptyPlayer.length}`);
wanted.forEach((themeId, i) => {
  emptyPlayer[i].themeId = themeId;
  emptyPlayer[i].secondThemeId = null;
  emptyPlayer[i].degraded = false;
  emptyPlayer[i].builtAt = 1;
});
s.warehouse = { ...emptyWh };
s.population = 80;
const daily = computeDailyBriefing({
  day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: s.gold,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: s.inflationIndex, pendingArrivals: 0,
  totalMonths: s.totalMonths, chains: s.chains,
  peoplesBank: s.peoplesBank, palaceGold: s.palaceOfPeople.gold,
  lastMonthStats: s.lastMonthStats, playerLevel: 99,
} as any);
for (const l of daily.missing) collected.push(['daily/missing', l.textAr]);
const missingText = daily.missing.map((l) => l.textAr).join('\n');
check('daily missing names حجر in Arabic', missingText.includes('حجر'),
  missingText.replace(/\n/g, ' | '));
check('daily missing cap declares the rest', /و\d+ أماكن متوقفة أخرى/.test(missingText) || missingText.includes('نحاس'),
  missingText.replace(/\n/g, ' | '));

// ── Integrity of every final composed segment ──
const TECH = ['محلي', 'إثبات', 'موثوق', 'undefined', 'NaN', 'null'];
let segments = 0;
const over: string[] = [], latin: string[] = [], broken: string[] = [];
for (const [from, text] of collected) {
  for (const seg of text.split('\n')) {
    const t = seg.trim();
    if (!t) { broken.push(`${from}: empty segment in «${text}»`); continue; }
    segments++;
    if (t.split(/\s+/).filter(Boolean).length > 11) over.push(`${from}: ${t}`);
    if (/[A-Za-z]/.test(t)) latin.push(`${from}: ${t}`);
    if (TECH.some((w) => t.includes(w))) broken.push(`${from}: ${t}`);
    if (/\(\s*\)|أو\s*$|^\s*أو|،،|؛؛|\s{2,}/.test(t)) broken.push(`${from}: ${t}`);
    const open = (t.match(/\(/g) ?? []).length;
    const close = (t.match(/\)/g) ?? []).length;
    if (open !== close) broken.push(`${from}: unbalanced «${t}»`);
  }
}
check(`every segment <=11 words (${segments} segments)`, over.length === 0,
  over.slice(0, 5).join(' | '));
check('no Latin/raw-key word on the player face', latin.length === 0,
  latin.slice(0, 5).join(' | '));
check('no broken/technical segment', broken.length === 0,
  broken.slice(0, 5).join(' | '));

// ── Separators + compound names survive composition whole ──
const lineOf = (themeId: ThemeId) => getChainOperatingConditions({
  themeId, store: storeOf(0), warehouse: emptyWh, staffed: true, degraded: false,
}).map((c) => c.labelAr);
const weaver = lineOf('weaver').join('\n');
check('weaver alternatives keep both أو separators',
  weaver.includes('قطن أو كتان أو صوف في مخزن المبنى'), weaver);
check('cafe alternative separator kept',
  lineOf('cafe').some((l) => l === 'خضروات أو شاي في مخزن المبنى'),
  lineOf('cafe').join(' | '));
check('shoe compound alternative kept whole',
  lineOf('shoe_workshop').some((l) => l === 'جلد مدبوغ أو مطاط في مخزن المبنى'),
  lineOf('shoe_workshop').join(' | '));
check('restaurant meat choice kept whole',
  lineOf('restaurant').some((l) => l === 'لحم (غنم أو بقر) في مخزن المطعم'),
  lineOf('restaurant').join(' | '));
check('wheat-seed compound name kept whole',
  lineOf('wheat_farm').some((l) => l === 'بذور قمح في مخزن المبنى'),
  lineOf('wheat_farm').join(' | '));
check('brick kiln names حجر whole',
  lineOf('brick_kiln').some((l) => l === 'حجر في مخزن المملكة'),
  lineOf('brick_kiln').join(' | '));
check('gear workshop names نحاس whole',
  lineOf('gear_workshop').some((l) => l === 'نحاس في مخزن المملكة'),
  lineOf('gear_workshop').join(' | '));

// ── One-minute simulation stays clean ──
let sim: any = structuredClone(fresh);
let simOk = true;
try {
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
} catch { simOk = false; }
check('60-tick simulation clean', simOk && Number.isFinite(sim.gold),
  `gold=${sim?.gold}`);

console.log(`\n${pass} passed, ${fail} failed (${collected.length} lines, ${segments} segments)`);
process.exit(fail ? 1 : 0);
