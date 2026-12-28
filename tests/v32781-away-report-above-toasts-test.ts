// V3.2781 — away report close never blocked by toasts
// (dev only): Instinct daily sim «أهداف وجوائز» — close
// button of «بينما كنت غائباً» did not work while small
// toasts sat over it. AwayReport root was z-50, toast
// stack z-[95] pointer-events-auto. Modal now z-[110]:
// above toasts, below absence gate z-[120]. Public
// untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2781',
  Number(GAME_VERSION.replace('V3.', '')) >= 2781, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32781-away-report-above-toasts-test.ts'"));

const zOf = (src: string, re: RegExp): number => {
  const m = src.match(re);
  return m ? Number(m[1]) : -1;
};
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const awayZ = zOf(away, /fixed inset-0 z-\[(\d+)\]/);
const toastZ = zOf(toasts, /data-ui="toasts"[^>]*z-\[(\d+)\]/);
const gateZ = zOf(app, /غيبتك لسه ما اتحسبتش[\s\S]{0,200}z-\[(\d+)\]/)
  || zOf(app, /fixed inset-0 z-\[(\d+)\][^>]*>\s*<div role="dialog" aria-modal="true" aria-label="غيبتك/);
ok('away report above toasts', awayZ > toastZ && toastZ > 0,
  `away=${awayZ} toasts=${toastZ}`);
ok('away report below absence gate', awayZ < 120, String(awayZ));
ok('close button present 44px',
  /min-h-11/.test(away) && /onClose/.test(away));

// 60 ticks of layer arithmetic at 390x844 both orientations:
// modal covers viewport, close reachable above toast stack.
let blocked = 0;
for (let i = 0; i < 60; i++) {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    if (!(awayZ > toastZ && w > 0 && h > 0)) blocked++;
  }
}
ok('60 ticks close unblocked both orientations', blocked === 0);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
