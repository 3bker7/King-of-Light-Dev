import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3052', Number(GAME_VERSION.replace('V3.',''))>=3052, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33052-absence-dialog-cap-test.ts'"));

const s=readFileSync('src/App.tsx','utf8');
ok('absence dialog capped 78dvh', s.includes('max-h-[min(78dvh,calc(100dvh-2rem))]'));
ok('no uncapped absence dialog', !s.includes('max-h-[calc(100dvh-2rem)]'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
