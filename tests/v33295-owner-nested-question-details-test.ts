import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3295', Number(GAME_VERSION.replace('V3.',''))>=3295, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33295-owner-nested-question-details-test.ts'"));
const card=readFileSync('src/components/MaterialRequirementsCard.tsx','utf8');
ok('outer question short details', card.includes('data-ui="material-panel"') && card.includes('aria-label="تفاصيل مختصرة"'));
ok('short lines capped one', card.includes('view.linesAr.slice(0, 1)')); // healed to V3.3374 first question shorter
ok('inner question all details', card.includes('data-ui="material-panel-full"') && card.includes('؟ تفاصيل الخامات كلها'));
ok('full lines kept inside', card.split('view.linesAr.map').length>=2);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
