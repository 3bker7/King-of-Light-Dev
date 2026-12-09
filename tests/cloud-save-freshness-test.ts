// Cross-browser save freshness: same-month progress must win.
import { compareSaveFreshness, shouldAdoptCloudSaveOnSignIn } from '../src/net/cloudSync';
let pass=0, fail=0;
const check=(name:string,cond:boolean)=>{ if(cond){pass++;console.log('PASS ',name);}else{fail++;console.log('FAIL ',name);} };
check('newer month wins', compareSaveFreshness({totalMonths:4,progressSeconds:0,updatedAt:0},{totalMonths:3,progressSeconds:999999,updatedAt:999})>0);
check('same month later game progress wins (day 96 over day 93)', shouldAdoptCloudSaveOnSignIn({totalMonths:3,progressSeconds:93*3600,updatedAt:2000},{totalMonths:3,progressSeconds:96*3600,updatedAt:1000}));
check('stale same-month browser does not overwrite newer progress', compareSaveFreshness({totalMonths:3,progressSeconds:93*3600,updatedAt:9999},{totalMonths:3,progressSeconds:96*3600,updatedAt:1000})<0);
check('equal progress breaks by updatedAt', shouldAdoptCloudSaveOnSignIn({totalMonths:3,progressSeconds:10,updatedAt:1},{totalMonths:3,progressSeconds:10,updatedAt:2}));
check('legacy month-only callers still work', shouldAdoptCloudSaveOnSignIn(3,4) && !shouldAdoptCloudSaveOnSignIn(4,4));
console.log(`\ncloud-save-freshness: ${pass} passed, ${fail} failed`);
if(fail) process.exit(1);
