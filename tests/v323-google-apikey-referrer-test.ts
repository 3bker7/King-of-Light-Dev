// V3.23 — Root cause proven live 2026-12-11: dev-elsh3b.pages.dev IS in
// Firebase authorizedDomains, but the web API key HTTP-referrer list
// blocks it (identitytoolkit 403 from dev referer, 200 from public).
// Code must name that exact reason, never a generic message.
import { readFileSync } from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');
let pass=0,fail=0;const check=(n:string,c:boolean)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n)};
const auth=read('src/net/worldAuth.ts'),cfg=read('src/net/firebaseConfig.ts');
check('error code read from err.code not only message',auth.includes('.code'));
check('api-key-not-valid mapped',auth.includes('auth/api-key-not-valid'));
check('referrer-blocked named',auth.includes('HTTP referrer')||auth.includes('قيود مفتاح'));
check('preflight probe before popup',auth.includes('identitytoolkit.googleapis.com/v1/projects'));
check('preflight names current hostname',auth.includes('location.hostname'));
check('config documents referrer requirement',cfg.includes('dev-elsh3b.pages.dev/*'));
check('version V3.23',read('src/game/updateGuard.ts').includes('V3.23')&&read('index.html').includes('V3.23'));
console.log(`${pass}/${pass+fail}`);if(fail)process.exit(1);
