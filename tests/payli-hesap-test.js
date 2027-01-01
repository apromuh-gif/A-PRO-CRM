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
  _paidBeforeQuarter:()=>paid, _sameName:(a,b)=>String(a||"").trim()===String(b||"").trim(),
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

const is=(dept,ek)=>({assignedTo:'A',dept,dueDate:'2027-02-15',...ek});
const A={email:'a@x',displayName:'A',department:'proje',extraDepts:['teknik','satinalma']};
const pay=(tasks,u=A,q=1,y=2027)=>{ c.state.tasks=tasks; const p=c.payPartsAt(u,y,q); return p && JSON.parse(JSON.stringify(p)); };
// 1) yüzde girilmez: yan bölümde görev yoksa %100 ana; satın alma proje sayılır
assert.strictEqual(pay([]),null); assert.strictEqual(pay([is('satinalma')]),null,'satın alma ana paydan');
assert.strictEqual(pay([is('teknik',{dueDate:'2027-05-01'})]),null,'başka çeyreğin görevi');
for(const ek of [{perfDisi:true},{status:'iptal'},{deletedAt:'x'},{assignedTo:'B'}]) assert.strictEqual(pay([is('teknik',ek)]),null,JSON.stringify(ek));
assert.strictEqual(pay([is('teknik')],A,1,2026),null,'2027 öncesi pay yok');
assert.deepStrictEqual(Object.keys(pay([is('teknik')])),['proje','teknik']); W(pay([is('teknik')]).proje,0.7); W(pay([is('teknik')]).teknik,0.3);
// iki yan bölümde görev: %30 eşit bölünür
const B={...A,extraDepts:['teknik','muhasebe']}, iki=pay([is('teknik'),is('muhasebe')],B); W(iki.proje,0.7); W(iki.muhasebe,0.15); W(iki.teknik,0.15);
assert.strictEqual(pay([is('teknik')],{...A,extraDepts:[]}),null);
const S1={...A,department:'satis',extraDepts:['proje']};
// 2) ağırlıklı puan
c.state.tasks=[is('proje')];
const sc=c.personelScore(S1,'2027-03');
W(sc.skor,0.7*0.6+0.3*0.9); W(sc.skorGate,sc.skor); W(sc.coverage,1); assert.strictEqual(sc.rows.length,2); W(sc.rows[0].weightEff,0.7); W(sc.rows[1].weightEff,0.3);
assert(/Proje Grubu %30/.test(sc.rows[1].label)); assert.strictEqual(sc.parts.length,2);
assert.strictEqual(c.personelPrim(S1,'2026-03').parts,undefined);
// 3) görevler: her görev tek payda
const parts={proje:0.7,satis:0.3}, ctx=dep=>({name:'A',parts,main:'proje',dept:dep});
const gorevler=[{dept:'satis'},{dept:'satinalma'},{context:'proje'},{dept:'teknik',context:'servis'},{context:'genel'},{dept:'proje',context:'proje'}].map(t=>({...t,assignedTo:'A'}));
const say=dep=>gorevler.filter(t=>c.payTaskOk(t,ctx(dep)));
assert.strictEqual(say('proje').length+say('satis').length,gorevler.length); assert.strictEqual(say('satis').length,1);
assert(c.payTaskOk({dept:'satis',assignedTo:'B'},ctx('proje')),'başkasının görevine dokunulmaz');
assert(!c.payTaskOk({dept:'satis',assignedTo:'B',assignmentHistory:[{from:'A'}]},ctx('proje')),'devrettiği görev de tek payda');
assert.deepStrictEqual(JSON.parse(JSON.stringify(c.payDeptChoices('proje',['satis','satinalma','fatura']))),['proje','muhasebe']);
assert.deepStrictEqual(JSON.parse(JSON.stringify(c.payDeptChoices('satis',['proje','satis']))),['satis','proje']);
// satış yan görevi prime girmez: saha + satış + proje → %70 saha, %30 proje
{ const sv={...A,department:'saha',extraDepts:['satis','proje']}; const q=pay([is('satis'),is('proje')],sv); assert.deepStrictEqual(Object.keys(q),['saha','proje']); W(q.proje,0.3); }
assert(!/payKutusu|payCheck\(/.test(html),'yüzde girişi yok');
console.log('✅ paylı hesap testleri geçti');
