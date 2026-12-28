// V3.2429 — province-event label in the away report wraps
// instead of truncating. The row (AwayReport) is a
// non-interactive li: label span carried `truncate` alone, no
// title and no expansion path, while real labels reach 53-61
// chars (dissolve template in provinces.ts with the longest
// name الياسمين, + الثانية on reuse; camp_full template in
// monthlyProcessor.ts). The deleted tail is the event's core
// ("وعادت أراضيها للولايات المجاورة" / "ومفيش معاد مضمون").
// Geometry (pinned classes): panel max-w-md w-full inside
// p-3, body px-5, card p-2.5 + border, ul pr-0.5, li gap-2,
// month span shrink-0 (~42px text-xs).
// 390x844: panel 366, label budget 366-40-22-2-8-42 = 252.
// 844x390: panel 448, label budget 448-40-22-2-8-42 = 334.
// At ~6px/char text-xs bold: dissolve 53ch = 318 (clips
// portrait, sound landscape), longest 61ch = 366 (clips
// both), camp_full 59ch = 354 (clips both). The list is
// already max-h-28 overflow-y-auto, so a wrapped second
// line is absorbed by its own scroll.
// Fix: one class swap on the label span, truncate ->
// min-w-0 break-words leading-snug (V3.2419 pattern).
// Choice recorded (Ahmed rule): wrap over title (no touch
// path), line-clamp (hides the tail), smaller font, or
// shortening labelAr at source (identity, all consumers).
// No economy/aria-label/-used/face-text change. Models are
// pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/AwayReport.tsx', 'utf8');
const prov = readFileSync('src/game/provinces.ts', 'utf8');
const mp = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2429', Number(GAME_VERSION.replace('V3.', '')) >= 2429, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32429-away-province-event-wrap-test.ts'));
ok('panel geometry pins kept',
  src.includes('w-full max-w-md max-h-[85dvh]') &&
  src.includes('overflow-y-auto parchment-scroll px-5 py-4'));
ok('province list scroll pins kept',
  src.includes('<ul className="space-y-1 max-h-28 overflow-y-auto pr-0.5">') &&
  src.includes('report.provinceEvents.slice(0, 8)'));
ok('label wraps, no truncate left on it',
  src.includes('<span className="min-w-0 break-words leading-snug">{ev.labelAr}</span>') &&
  !src.includes('<span className="truncate">{ev.labelAr}</span>'));
ok('month span shrink-0 kept',
  src.includes('className="shrink-0 text-xs text-[#7A674D] tabular-nums-latin"'));
ok('row stays non-interactive li',
  src.includes('className="flex items-center justify-between gap-2 text-xs font-bold text-[#4F3F2B]"'));
ok('real dissolve template + longest name',
  prov.includes('انحلّت ${formatProvinceTitle(p.nameAr)} وعادت أراضيها للولايات المجاورة') &&
  prov.includes("'الياسمين'") &&
  prov.includes('`${baseName} الثانية`'));
ok('real camp_full template',
  mp.includes('مخيم الوصول ممتلئ — ${newcomersCountAr(nextPendingArrivals)} في الطريق، ومفيش معاد مضمون'));

// Geometry model: label budget vs real label lengths.
const budget390 = 366 - 40 - 22 - 2 - 8 - 42; // 252
const budget844 = 448 - 40 - 22 - 2 - 8 - 42; // 334
const dissolve = 'انحلّت ولاية الياسمين وعادت أراضيها للولايات المجاورة';
const longest = 'انحلّت ولاية الياسمين الثانية وعادت أراضيها للولايات المجاورة';
const camp = 'مخيم الوصول ممتلئ — خمسة قادمين في الطريق، ومفيش معاد مضمون';
const need = (s: string) => s.length * 6; // ~6px/char text-xs bold
ok('390x844 dissolve label clipped before fix',
  dissolve.length === 53 && need(dissolve) > budget390,
  `${need(dissolve)} vs ${budget390}`);
ok('844x390 dissolve sound, longest still clipped',
  need(dissolve) <= budget844 && longest.length === 61 &&
  need(longest) > budget844,
  `${need(longest)} vs ${budget844}`);
ok('camp_full clipped both orientations',
  camp.length === 59 && need(camp) > budget844 && need(camp) > budget390,
  `${need(camp)} vs ${budget390}/${budget844}`);
ok('wrapped longest fits two lines in scroll list',
  Math.ceil(need(longest) / budget390) === 2 &&
  Math.ceil(need(longest) / budget844) === 2);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
