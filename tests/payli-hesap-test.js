// Departman paylı hesap (2027+): pay seçimi, görev dağıtımı, ağırlıklı puan/prim, pay değişikliğinde kapanmış çeyreğin korunması.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const a=html.indexOf('// ═══ PAYLI HESAP BAŞI'), b=html.indexOf('// ═══ PAYLI HESAP SONU');
assert(a>0&&b>a,'paylı hesap bloğu yok');
const W=(x,y)=>assert(Math.abs(x-y)<1e-6, x+' ≠ '+y);
let paid=0, evals=[];
const c={PRIM_ODEME_ILK_YIL:2027, today:()=>'2027-05-10',
  DEPT_LABEL:{satis:'Satış',proje:'Proje Grubu',teknik:'Teknik Servis',muhasebe:'Muhasebe',stok:'Stok'},
  DEPT_PARENT:{satinalma:'proje',fatura:'muhasebe',stok:'muhasebe'},
  EVAL_CRITERIA_2027:{satis:[1],saha:[1],teknik:[1],proje:[1],muhasebe:[1],stok:[1]},
  _periodYear:p=>Number(String(p).slice(0,4)), _monthNum:p=>Number(String(p).slice(5,7)),
  _periodQuarter:p=>Math.ceil(Number(String(p).slice(5,7))/3),
  state:{users:[], evalConfig:{proje:{primBase:2000,threshold:0.7}, satis:{primBase:9999,threshold:0.7}}}, DEFAULT_EVAL_CONFIG:{},
  _paidBeforeQuarter:()=>paid,
};
// Departman başına sahte hesap: E(d, dönem) = base × oran(d, ay)
let oran={proje:m=>0.1*m, satis:m=>0.05*m}, gate={proje:true,satis:true}, bases=[];
c._personelScoreDept=(p,per)=>{ const d=p.department; evals.push(d); const r={kod:'gorev_disiplin',label:'Görev',weight:1,weightEff:1,oran:0.5,na:false};
  return {dept:d, cfg:{threshold:0.7,primBase:c.state.evalConfig[d]?.primBase||0}, ev:null, rows:[r], avail:[r], missing:[], naRows:[], naWeight:0, applicableWeight:1, totalWeight:1,
    coverage:1, wsum:1, skor:d==='proje'?0.9:0.6, skorGate:d==='proje'?0.9:0.6, managerScore:4, managerScoreMonth:4}; };
c._personelPrimDept=(p,per,ovr)=>{ const d=p.department, sc=c._personelScoreDept(p,per); const base=ovr?ovr.base:sc.cfg.primBase; bases.push(base);
  const m=c._monthNum(per), g=typeof gate[d]==='function'?gate[d](m):gate[d], r=oran[d](m), e=g?base*r:0;
  return {...sc, pass:g, gateOk:g, covOk:true, failReason:g?'':'Eşik altı', base, baseSource:ovr?ovr.baseSource:'departman', minCoverage:0.7, profitMissing:false, kpiMissing:d==='satis',
    year:c._periodYear(per), quarter:c._periodQuarter(per), month:m, elapsed:m/12, isQ4:m>9, overDue:false, overForecastOnly:false, overForecast:0, primRatio:r, overRatio:0,
    baseAmount:e, overAmount:0, breakdown:{gorev_disiplin:e}, earnedToDate:e, paidBefore:paid, thisQuarterPayable:Math.max(0,e-paid), carry:0, primAmount:e, name:p.displayName}; };
vm.createContext(c);
vm.runInContext(html.slice(a,b),c);

const P=(pay,ek)=>({email:'a@x',displayName:'A',department:'proje',extraDepts:['satis','satinalma'],primPay:pay,...ek});
const S=parts=>({2027:[{q:1,parts}]});
// 1) pay yoksa / 2026'da / %100 ana: eski yol, tek departman
assert.strictEqual(c.payPartsAt(P(),2027,1),null);
assert.strictEqual(c.payPartsAt(P({2026:[{q:1,parts:{proje:50,satis:50}}]}),2026,1),null,'2027 öncesi pay yok');
assert.strictEqual(c.payPartsAt(P(S({proje:100})),2027,1),null);
assert.strictEqual(c.personelScore(P(),'2027-03').parts,undefined);
assert.strictEqual(c.personelPrim(P(),'2027-03').parts,undefined);
// 2) 70/30 ağırlıklı puan
const u=P(S({proje:70,satis:30}));
const sc=c.personelScore(u,'2027-03');
W(sc.skor,0.7*0.9+0.3*0.6); W(sc.skorGate,sc.skor); W(sc.coverage,1); assert.strictEqual(sc.rows.length,2); W(sc.rows[0].weightEff,0.7); W(sc.rows[1].weightEff,0.3);
assert(/Satış %30/.test(sc.rows[1].label)); assert.strictEqual(sc.parts.length,2);
// 3) 70/30 prim: tek Tam Prim (ana departman), pay ağırlığı
bases=[]; let pr=c.personelPrim(u,'2027-03');
assert(bases.every(x=>x===2000),'her payda ana departman Tam Primi: '+bases);
W(pr.base,2000); W(pr.earnedToDate,0.7*2000*0.3+0.3*2000*0.15); W(pr.thisQuarterPayable,pr.earnedToDate); W(pr.rows[0].amt+pr.rows[1].amt,pr.earnedToDate); W(pr.payAdj,0);
assert(pr.kpiMissing,'bir payda veri eksikse kayıt kapalı'); assert(pr.pass);
// kişiye özel tutar
W(c.personelPrim(P(S({proje:70,satis:30}),{primBaseByYear:{2027:4000}}),'2027-03').base,4000);
// 4) bir payın kapısı kapalı → yalnız diğeri öder
gate.satis=false; pr=c.personelPrim(u,'2027-03'); W(pr.earnedToDate,0.7*2000*0.3); assert(pr.pass); assert.strictEqual(pr.parts.filter(x=>x.pass).length,1);
gate.proje=false; pr=c.personelPrim(u,'2027-03'); assert(!pr.pass && /Proje Grubu/.test(pr.failReason) && /Satış/.test(pr.failReason)); W(pr.earnedToDate,0);
gate={proje:true,satis:true};
// 5) önceki ödeme toplamdan BİR kez düşülür
paid=300; pr=c.personelPrim(u,'2027-06'); W(pr.earnedToDate,0.7*2000*0.6+0.3*2000*0.3); W(pr.thisQuarterPayable,pr.earnedToDate-300); paid=0;
// 6) pay 3. çeyrekte değişirse 1-2. çeyrek hak edişi değişmez
const d=P({2027:[{q:1,parts:{proje:70,satis:30}},{q:3,parts:{proje:20,satis:80}}]});
const E2=c.personelPrim(u,'2027-06').earnedToDate;
W(c.personelPrim(d,'2027-06').earnedToDate,E2);
W(c.personelPrim(d,'2027-09').earnedToDate, E2 + 0.2*2000*(0.9-0.6) + 0.8*2000*(0.45-0.3));
// sonradan tanımlanan pay önceki çeyreği %100 ana departmanla tutar
const g=P({2027:[{q:2,parts:{proje:50,satis:50}}]});
W(c.personelPrim(g,'2027-03').earnedToDate,2000*0.3);
W(c.personelPrim(g,'2027-06').earnedToDate,2000*0.3 + 0.5*2000*0.3 + 0.5*2000*0.15);
W(c.personelPrim(g,'2027-06').rows.reduce((x,r)=>x+r.amt,0)+c.personelPrim(g,'2027-06').payAdj, c.personelPrim(g,'2027-06').earnedToDate);
// 6b) kapı değişince: payın olmadığı çeyreğin satışı yazılmaz, kazanılmamış para düşülmez
gate={proje:true, satis:m=>m>3};
const g2=P({2027:[{q:2,parts:{proje:50,satis:50}}]});
W(c.personelPrim(g2,'2027-06').earnedToDate, 2000*0.3 + 0.5*2000*0.3 + 0.5*2000*(0.3-0.15));
gate={proje:true, satis:m=>m<=3};
W(c.personelPrim(g2,'2027-06').earnedToDate, 2000*0.3 + 0.5*2000*0.3);
gate={proje:true,satis:true};
// 7) görevler: her görev tek payda
const parts={proje:0.7,satis:0.3}, ctx=dep=>({name:'A',parts,main:'proje',dept:dep});
const gorevler=[{dept:'satis'},{dept:'satinalma'},{context:'proje'},{dept:'teknik',context:'servis'},{context:'genel'},{dept:'proje',context:'proje'}].map(t=>({...t,assignedTo:'A'}));
const say=dep=>gorevler.filter(t=>c.payTaskOk(t,ctx(dep)));
assert.strictEqual(say('proje').length+say('satis').length,gorevler.length); assert.strictEqual(say('satis').length,1);
assert(c.payTaskOk({dept:'satis',assignedTo:'B'},ctx('proje')),'başkasının görevine dokunulmaz');
assert(!c.payTaskOk({dept:'satis',assignedTo:'B',assignmentHistory:[{from:'A'}]},ctx('proje')),'devrettiği görev de tek payda');
// 8) yürürlük çeyreği
assert.strictEqual(c.payEffectiveQuarter(2027,[]),2); assert.strictEqual(c.payEffectiveQuarter(2028,[]),1); assert.strictEqual(c.payEffectiveQuarter(2026,[]),null);
assert.strictEqual(c.payEffectiveQuarter(2027,[2]),3); assert.strictEqual(c.payEffectiveQuarter(2027,[4]),null);
// 9) doğrulama ve kayıt
const dv=(g2)=>c.payCheck(g2,'proje');
assert(!dv({proje:'70',satis:'30'}).hata); assert.deepStrictEqual(JSON.parse(JSON.stringify(dv({proje:'70',satis:'30'}).parts)),{proje:70,satis:30});
assert(/100/.test(dv({proje:'70',satis:'20'}).hata)); assert(/Proje Grubu/.test(dv({satis:'100'}).hata)); assert(dv({proje:'x'}).hata); assert(dv({proje:'',satis:''}).parts===null);
const H=(list,q,p)=>JSON.parse(JSON.stringify(c.payHistory(list,q,p,'proje')));
assert.deepStrictEqual(H(undefined,1,{proje:70,satis:30}),[{q:1,parts:{proje:70,satis:30}}]);
assert.deepStrictEqual(H([{q:1,parts:{proje:70,satis:30}}],3,{proje:50,satis:50}).map(x=>x.q),[1,3]);
assert.strictEqual(H([{q:1,parts:{proje:70,satis:30}}],3,{proje:70,satis:30}).length,1,'değişiklik yoksa yeni kayıt yok');
assert.deepStrictEqual(H([{q:1,parts:{proje:70,satis:30}}],3,null)[1].parts,{proje:100});
assert.deepStrictEqual(H(undefined,1,null),[]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(c.payDeptChoices('proje',['satis','satinalma','fatura']))),['proje','satis','muhasebe']);
// 10) ek departman kaldırılınca pay da düşer
assert(/deptler\.length<2\)\s*\{[^}]*payHistory\(mevcut\[yil\], q, null/.test(html),'kaldırılan departmanın payı sıfırlanır');
assert(/yil!==recordYear\(\)/.test(html),'hedef uyarısı yanlış yıla yönlendirmez');
console.log('✅ paylı hesap testleri geçti');
