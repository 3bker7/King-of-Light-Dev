// V3.22 — Google sign-in on dev domain: unauthorized-domain must be
// named honestly (not generic), popup-blocked mapped, config documents
// dev-elsh3b.pages.dev authorized-domain requirement.
import { readFileSync } from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');
let pass=0,fail=0;const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n)};
const auth=read('src/net/worldAuth.ts'),cfg=read('src/net/firebaseConfig.ts');
check('unauthorized-domain mapped',auth.includes('auth/unauthorized-domain'));
check('unauthorized message mentions link not enabled',auth.includes('غير مفعّل على هذا الرابط'));
check('popup-blocked mapped',auth.includes("raw.includes('auth/popup-blocked')"));
check('config documents dev domain',cfg.includes('dev-elsh3b.pages.dev'));
check('version V3.22',read('src/game/updateGuard.ts').includes('V3.22')&&read('index.html').includes('V3.22'));
console.log(`${pass}/${pass+fail}`);if(fail)process.exit(1);
