// V3.147 human needs: specific need -> stock+money+price -> buy -> comfort; substitute; unmet signals producer.
import { HUMAN_NEEDS, householdNeedThisMonth, chooseNeedGood, needComfortBonus } from '../src/game/humanNeeds';
let pass=0,fail=0; const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};
check('13 needs cover 13 goods (incl oil gas + jewelry)', HUMAN_NEEDS.length===13 && new Set(HUMAN_NEEDS.map(n=>n.good)).size===13);
check('kinds food drink clothing housing energy tools', ['food','drink','clothing','housing','energy','tools'].every(k=>HUMAN_NEEDS.some(n=>n.kind===k)));
check('every need substitute+producer+effect', HUMAN_NEEDS.every(n=>n.substitute&&n.producerTheme&&n.effectAr.length>3));
const winter=householdNeedThisMonth(3,11);
check('deterministic need', householdNeedThisMonth(3,11).good===winter.good);
const coal=HUMAN_NEEDS.find(n=>n.good==='coal')!;
check('preferred bought when stocked+affordable', chooseNeedGood(coal,g=>g==='coal'?2:0,g=>g==='coal'?12:8,500,200)?.good==='coal');
check('substitute when preferred empty', chooseNeedGood(coal,g=>g==='wood'?2:0,g=>g==='coal'?12:8,500,200)?.isSubstitute===true);
check('unmet no stock', chooseNeedGood(coal,()=>0,()=>12,500,200)===null);
check('unmet no money above reserve', chooseNeedGood(coal,()=>5,()=>12,150,200)===null);
check('comfort only recent buyers capped', needComfortBonus([{needComfortMonth:5,needComfortPoints:5},{needComfortMonth:5,needComfortPoints:5}],5)>0 && needComfortBonus([{needComfortMonth:1,needComfortPoints:5}],5)===0);
check('seasonal coal winter only', coal.months.includes(11)&&!coal.months.includes(6));
console.log(`v3147 ${pass}/${pass+fail}`); if(fail)process.exit(1);
