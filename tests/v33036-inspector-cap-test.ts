import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3036', Number(GAME_VERSION.replace('V3.',''))>=3036, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33036-inspector-cap-test.ts'"));
const src=readFileSync('src/components/Inspector.tsx','utf8');
ok('inspector desktop cap 78dvh', src.includes('lg:max-h-[min(78dvh,calc(100dvh-140px))]'));
ok('no uncapped desktop height', !src.includes('lg:max-h-[calc(100dvh-140px)]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
