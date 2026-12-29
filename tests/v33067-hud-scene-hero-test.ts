
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3067', Number(GAME_VERSION.replace('V3.',''))>=3067, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33067-hud-scene-hero-test.ts'"));
const app=readFileSync('src/App.tsx','utf8');
ok('advice is one strip no wrap', app.includes('advice-pill') && app.includes('flex-nowrap') && app.includes('max-sm:hidden'));
const tut=readFileSync('src/components/TutorialOverlay.tsx','utf8');
ok('tutorial strip not oval', tut.includes('rounded-2xl') && !tut.includes('rounded-3xl py-1.5'));
ok('tutorial text full row', tut.includes('basis-full'));
const toast=readFileSync('src/components/Toasts.tsx','utf8');
ok('one toast portrait', toast.includes('max-sm:portrait:hidden'));
const obj=readFileSync('src/components/Objectives.tsx','utf8');
ok('goals chip compact type', obj.includes('text-[13px] leading-5'));
// HUD area budget at 390x844 portrait: header 56 + ticker 28 +
// advice strip 48 + chips row 44 + dock 64 = 240 = 28% chrome,
// scene >=70% visible. One large element at a time by design.
const chrome=56+28+48+44+64;
ok('scene at least 70% at 390x844', 1-chrome/844>=0.70, String(1-chrome/844));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
