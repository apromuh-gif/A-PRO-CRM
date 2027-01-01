// 2027 kalite: (a) çeyrek süzgeci gerçek fonksiyonda — Ç1'de biten ve Ç3'teki kayıtlar Ç2 sonucunu değiştirmez;
// (b) eksik veri sahipliği; (c) ölçülebilen ağırlık <%70 ise kalite yönetim kararı olmadan ödenmez.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const main=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].sort((a,b)=>b[1].length-a[1].length)[0][1];
const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':(k==='length'?0:el()),apply:()=>el(),construct:()=>el(),set:()=>true});
let NOW='2027-10-20';
class D extends Date{ constructor(...a){ a.length?super(...a):super(NOW+'T12:00:00'); } static now(){ return new D().getTime(); } }
const c={console:{log(){},warn(){},error(){}},setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},window:el(),document:el(),navigator:el(),localStorage:{getItem:()=>null,setItem(){}},sessionStorage:{getItem:()=>null,setItem(){}},firebase:el(),location:el(),fetch:()=>new Promise(()=>{}),Intl,Date:D,Math,JSON};
vm.createContext(c); vm.runInContext(main+'\n;globalThis.__S=state;globalThis.__E=code=>eval(code);',c); c.window={};
c.__E("p27SirketMarj=()=>100");   // kâr kapısı açık (ayrı test edilir)
const S=c.__S, E=c.__E;
const ali={email:'a@x',displayName:'Ali',department:'saha'};
const q2=(kod,dept)=>E("_QW={from:'2027-04',ay:3}; try{ personelCritOran(evalCriteriaFor('"+dept+"',2027).find(k=>k.kod==='"+kod+"')||{kod:'"+kod+"',auto:true},'Ali','2027-06','"+dept+"',null,null) }finally{ _QW=null }");
const bos=()=>Object.assign(S,{users:[ali],tasks:[],proposals:[],services:[],maintenances:[],visits:[],appointments:[],fieldReports:[],opportunities:[],evaluations:[],primLedger:{},targetsByYear:{2027:{company:1e6,reps:{},serviceReps:{},profitReps:{},activityReps:{}}},perfKpi:{2027:{revisions:{},stock:{counts:[],requests:[],receipts:[]},projects:{}}},perfKpiStatus:{2027:'ok'},profitStatus:'ok',evalConfig:{saha:{primBase:2000}}});
const proj=(id,bas,bit)=>({id,title:id,stage:'KAZANILDI',execSiteLead:'Ali',execStartedAt:bas,wonAt:bas,execClosedAt:bit||'',execActive:!bit,salesType:'proje',execStageHistory:[{stage:'saha',at:bas}],createdAt:bas});
const fr=(pid,d,ek)=>({id:pid+d,projectId:pid,status:'tamam',reportDate:d,safetyIncidents:[],reworkItems:[],...ek});
const bad={safetyIncidents:[{desc:'x'}],reworkItems:[{cause:'uygulama'}]};
// (a) her ölçüm için: yalnız Ç2 kayıtları → sonuç; Ç1 (kapanmış) ve Ç3 kayıtları eklenince aynı kalır
const tablo=[
  ['isg_disiplin','saha',()=>{S.opportunities=[proj('p2','2027-04-05')]; S.fieldReports=[fr('p2','2027-05-03')];},()=>{S.opportunities.push(proj('p1','2027-01-05','2027-02-20')); S.fieldReports.push(fr('p1','2027-02-01',bad),fr('p2','2027-08-02',bad));}],
  ['iscilik_kalite','saha',()=>{S.opportunities=[proj('p2','2027-04-05')]; S.fieldReports=[fr('p2','2027-05-03')];},()=>{S.opportunities.push(proj('p1','2027-01-05','2027-02-20')); S.fieldReports.push(fr('p1','2027-02-01',bad),fr('p2','2027-08-02',bad));}],
  ['saha_rapor','saha',()=>{S.opportunities=[proj('p2','2027-04-05')]; S.fieldReports=[fr('p2','2027-05-03')];},()=>{S.opportunities.push(proj('p1','2027-01-05','2027-02-20')); S.fieldReports.push(fr('p1','2027-02-01'),fr('p2','2027-08-02'));}],
  ['proje_butce','saha',()=>{S.opportunities=[proj('p2','2027-04-05')]; S.perfKpi[2027].projects={p2:{plannedCostEur:100,shippedCostEur:50}};},()=>{S.opportunities.push(proj('p1','2027-01-05','2027-02-20'),proj('p3','2027-08-01')); S.perfKpi[2027].projects.p1={plannedCostEur:10,shippedCostEur:30}; S.perfKpi[2027].projects.p3={plannedCostEur:10,shippedCostEur:30};}],
  ['kesif_sure','proje',()=>{S.proposals=[{id:'a',preparedBy:'Ali',sentDate:'2027-05-02',validUntil:'2027-05-10',createdAt:'2027-05-01'}];},()=>{S.proposals.push({id:'b',preparedBy:'Ali',validUntil:'2027-02-10',createdAt:'2027-02-01',status:'Gönderildi'},{id:'c',preparedBy:'Ali',validUntil:'2027-11-10',createdAt:'2027-08-01',status:'Taslak'});}],
  ['acik_servis','teknik',()=>{S.services=[{id:'s2',assignedTo:'Ali',serviceContact:'Ali',execActive:true,execStartedAt:'2027-05-01',execTargetDate:'2027-12-30',createdAt:'2027-05-01'}];},()=>{S.services.push({id:'s1',assignedTo:'Ali',serviceContact:'Ali',execActive:true,execStartedAt:'2027-01-05',execClosedAt:'2027-02-01',execTargetDate:'2027-01-08',createdAt:'2027-01-05'},{id:'s3',assignedTo:'Ali',serviceContact:'Ali',execActive:true,execStartedAt:'2027-08-01',execTargetDate:'2027-08-02',createdAt:'2027-08-01'});}],
  ['cozum_suresi','teknik',()=>{S.services=[{id:'s2',assignedTo:'Ali',serviceContact:'Ali',execStartedAt:'2027-05-01',execClosedAt:'2027-05-02',execTargetDate:'2027-05-09'}];},()=>{S.services.push({id:'s1',serviceContact:'Ali',assignedTo:'Ali',execStartedAt:'2027-01-01',execClosedAt:'2027-02-01',execTargetDate:'2027-01-09'},{id:'s3',serviceContact:'Ali',assignedTo:'Ali',execStartedAt:'2027-08-01',execClosedAt:'2027-09-01',execTargetDate:'2027-08-09'});}],
  ['aktivite','satis',()=>{S.visits=[{assignedTo:'Ali',date:'2027-05-02'}];},()=>{S.visits.push({assignedTo:'Ali',date:'2027-02-02'},{assignedTo:'Ali',date:'2027-08-02'});}],
  ['gorev_disiplin','saha',()=>{S.tasks=[{id:'t2',assignedTo:'Ali',status:'onaylandi',dueDate:'2027-05-10',completedAt:'2027-05-09',createdAt:'2027-05-01'}];},()=>{S.tasks.push({id:'t1',assignedTo:'Ali',status:'acik',dueDate:'2027-02-10',createdAt:'2027-02-01'},{id:'t3',assignedTo:'Ali',status:'acik',dueDate:'2027-08-10',createdAt:'2027-08-01'});}],
];
const hata=[];
for(const [kod,dept,once,sonra] of tablo){
  bos(); ali.department=dept; once(); const a=q2(kod,dept); assert(a!=null,kod+': Ç2 ölçülmeli'); sonra(); const b=q2(kod,dept);
  if(Math.abs(a-b)>1e-9) hata.push(kod+' '+a+' → '+b);
}
assert.strictEqual(hata.join(' | '),'','çeyrek dışı kayıt sonucu değiştirdi');
// Ç1'de açılıp Ç2'de hâlâ geciken arıza kaybolmaz
bos(); ali.department='teknik'; S.services=[{id:'s1',assignedTo:'Ali',serviceContact:'Ali',execActive:true,execStartedAt:'2027-02-01',execTargetDate:'2027-02-08',createdAt:'2027-02-01'}];
assert.strictEqual(q2('acik_servis','teknik'),0,'Ç1 devri geciken arıza');
// (b) eksik veri sahipliği
ali.department='saha';
const tur=(kod)=>{ const p=E("_p27Dept(state.users[0],'saha',2027,2,'2027-06')"); return p.kalite.find(x=>x.kod===kod); };
bos(); S.opportunities=[proj('p2','2027-04-05')];   // saha aşamasında proje, hiç rapor yok, bütçe yok
assert.strictEqual(tur('isg_disiplin').durum,'bekliyor'); assert(/personel eksiği/.test(tur('isg_disiplin').not), tur('isg_disiplin').not);
assert.strictEqual(tur('iscilik_kalite').durum,'bekliyor'); assert(/personel eksiği/.test(tur('termin_uyum').not),'iş programı yok');
assert(/yönetici eksiği/.test(tur('proje_butce').not), tur('proje_butce').not);
bos(); assert.strictEqual(tur('isg_disiplin').durum,'yok','proje yoksa olay yok'); assert.strictEqual(tur('proje_butce').durum,'yok'); assert.strictEqual(tur('termin_uyum').durum,'yok');
// uyarı + 10 gün → sıfır
bos(); S.opportunities=[proj('p2','2027-04-05')]; S.tasks=[{dedupeKey:'veri_uyari_a@x_2027Q2',createdAt:'2027-07-02',assignedTo:'Ali',perfDisi:true,status:'acik'}];
assert.strictEqual(tur('isg_disiplin').durum,'sifir');
// açık çeyrek: yönetici puanı "eksik" sayılmaz
NOW='2027-05-15'; bos(); assert.strictEqual(tur('yonetici').durum,'yok'); assert(/çeyrek bitmedi/.test(tur('yonetici').not)); NOW='2027-10-20';
// (c) ölçülebilen <%70, puan ≥%70 → karar olmadan 0, "öde" kararıyla orantılı; ciro etkilenmez
ali.department='satis'; bos(); S.evalConfig={satis:{primBase:2000}}; S.evaluations=[{id:'e',personEmail:'a@x',period:'2027-06',qScore:5}];
S.targetsByYear[2027]={company:1000,reps:{Ali:1000},serviceReps:{},profitReps:{Ali:20},karOran:20,activityReps:{}}; E("_cumMarginPct=()=>null");
S.opportunities=[{id:'w',assignedTo:'Ali',value:1000,stage:'KAZANILDI',wonAt:'2027-05-02',createdAt:'2027-01-02',fiscalYear:2027,salesType:'proje'}];
S.visits=Array.from({length:60},()=>({assignedTo:'Ali',date:'2027-05-02'}));
let p=c.personelPrim(ali,'2027-06');
assert(p.kararGerekli && p.coverage<0.70 && p.skorGate>=0.70); assert(Math.abs(p.kaliteCeyrek-0.25)<1e-9,'yalnız yönetici payı'); assert(p.ciroKum>0 && p.thisQuarterPayable>0);
const k=c.personelPrim(ali,'2027-06',{odensin:true,gerekce:'x'}); assert(k.kaliteCeyrek>p.kaliteCeyrek); assert(Math.abs(k.thisQuarterPayable-p.thisQuarterPayable-(k.kaliteCeyrek-p.kaliteCeyrek))<1e-9);
// açık çeyrek işareti
NOW='2027-05-15'; assert.strictEqual(c.personelPrim(ali,'2027-06').ceyrekAcik,true); NOW='2027-10-20';
console.log('✅ 2027 çeyrek süzgeci, eksik veri ve yönetim kararı testleri geçti');
