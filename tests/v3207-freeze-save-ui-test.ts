import { readFileSync } from 'fs';
const save=readFileSync('src/game/save.ts','utf8');
const toast=readFileSync('src/components/Toasts.tsx','utf8');
let pass=0,fail=0;const ok=(n:string,c:boolean)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n)};
ok('openGoals serialized',save.includes('openGoals: state.openGoals'));
ok('toast portrait scene-top anchor',toast.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]'));
console.log(`${pass}/${pass+fail}`);if(fail)process.exit(1);
