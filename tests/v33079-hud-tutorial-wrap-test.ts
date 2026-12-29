import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3079', Number(GAME_VERSION.replace('V3.',''))>=3079, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33079-hud-tutorial-wrap-test.ts'"));
const tut=readFileSync('src/components/TutorialOverlay.tsx','utf8');
// owner HUD defect open: quoted 'flex-wrap' token never applied,
// basis-full text squeezed beside buttons = unnatural wrapping
ok('no quoted flex-wrap token', !tut.includes("'flex-wrap"));
ok('tutorial strip wraps clean', tut.includes('flex flex-wrap items-center'));
ok('tutorial text full row', tut.includes('basis-full'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
